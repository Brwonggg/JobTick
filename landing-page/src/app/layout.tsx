import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], weight: ['200', '300', '400', '500', '600'] })

export const metadata: Metadata = {
    title: 'Modern Job Tracker',
    description: 'Land your next role beautifully.',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="en" className="scroll-smooth">
            <body className={`${inter.className} min-h-screen flex flex-col`}>
                {/* Subtle background gradient to support the glass layers */}
                <div className="fixed inset-0 bg-gradient-to-br from-[#FAFAFA] to-[#EDEFFF] -z-10" />
                {children}
            </body>
        </html>
    )
}
