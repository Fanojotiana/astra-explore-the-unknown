/** Splits text into masked characters for GSAP reveals while staying readable to screen readers. */
export default function SplitTitle({ lines, className = '', as: Tag = 'h1', lineClassName = '', id }) {
  const label = lines.join(' ')
  return (
    <Tag id={id} className={className} aria-label={label}>
      {lines.map((line, li) => (
        <span key={li} className={`block ${lineClassName}`} aria-hidden="true">
          {line.split(' ').map((word, wi) => (
            <span key={wi} className="mr-[0.22em] inline-block whitespace-nowrap last:mr-0">
              {[...word].map((ch, ci) => (
                <span key={ci} className="mask">
                  <span data-char>{ch}</span>
                </span>
              ))}
            </span>
          ))}
        </span>
      ))}
    </Tag>
  )
}
