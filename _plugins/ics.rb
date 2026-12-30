# Finishes the calendar feed (events.ics) to the iCalendar standard (RFC 5545),
# which Liquid alone can't do: UTC timestamp, CRLF line endings and lines
# folded at 75 octets. Strict clients such as Outlook reject feeds without them.
Jekyll::Hooks.register :pages, :post_render do |page|
  next unless page.url == "/events.ics"

  stamp = Time.now.utc.strftime("%Y%m%dT%H%M%SZ")
  lines = page.output.gsub("@@DTSTAMP@@", stamp).split(/\r?\n/).reject(&:empty?)
  folded = lines.map do |line|
    parts = []
    current = +""
    line.each_char do |ch|
      limit = parts.empty? ? 75 : 74          # continuation lines start with a space
      if (current.bytesize + ch.bytesize) > limit
        parts << current
        current = +""
      end
      current << ch
    end
    parts << current
    parts.join("\r\n ")
  end
  page.output = folded.join("\r\n") + "\r\n"
end
