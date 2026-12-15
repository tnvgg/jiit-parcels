export default function Logo({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="24 19 73 73" className={className} aria-hidden="true">
      <path d="M27 31 Q60 26 94 30 Q97 55 93 81 Q60 85 28 82 Q24 56 27 31Z" fill="#E9B27A" />
      <path d="M53 28.2 L54 46 L60 43 L66 46 L67 28.3 Q60 27.8 53 28.2Z" fill="#FFF3DC" />
      <circle cx="47" cy="57" r="2.2" fill="#1F2A52" />
      <circle cx="73" cy="57" r="2.2" fill="#1F2A52" />
    </svg>
  )
}
