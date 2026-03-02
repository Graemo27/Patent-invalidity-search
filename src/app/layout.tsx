import type { Metadata } from 'next'
import '../index.css'

export const metadata: Metadata = {
  title: 'Patent Invalidity Search',
  description: 'Upload a patent or enter a valid application number from uspto.gov. Receive an industry-grade invalidity search table.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
