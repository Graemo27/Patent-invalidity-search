export default function Footer() {
  return (
    <footer className="flex items-center justify-between px-8 py-5 w-full backdrop-blur-sm"
      style={{ background: 'linear-gradient(84deg, rgba(255,255,255,0.76) 31%, rgba(255,255,255,0.70) 69%)' }}>
      <span className="text-sm text-fg-2">©2026, You.com</span>
      <div className="flex gap-8 text-sm font-medium text-fg-2">
        <span>Project code</span>
        <span>More demos</span>
        <span>Docs</span>
        <span>Discord</span>
      </div>
    </footer>
  );
}
