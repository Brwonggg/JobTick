"use client"

import React, { useState, useEffect } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { Briefcase, ArrowRight, MousePointer2, Layers, Focus, ChevronRight, LayoutDashboard } from 'lucide-react'

// --- Utility classes array for Feature Cards ---
const featureCards = [
    {
        title: "Smart Tracker",
        description: "Visualize every application with status lanes and clear actions.",
        icon: LayoutDashboard,
    },
    {
        title: "Tailor Effortlessly",
        description: "Customize templates for each company – fast. No friction.",
        icon: Layers,
    },
    {
        title: "Stay Focused",
        description: "Smooth transitions, no clutter. Your serene productivity zone.",
        icon: Focus,
    }
]

export default function Home() {
    const [scrolled, setScrolled] = useState(false)
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })

    // --- Scroll Tracking for Header ---
    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 50)
        }
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    // --- Parallax Mouse Tracker ---
    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({
                x: (e.clientX / window.innerWidth - 0.5) * 20,
                y: (e.clientY / window.innerHeight - 0.5) * 20,
            })
        }
        window.addEventListener('mousemove', handleMouseMove)
        return () => window.removeEventListener('mousemove', handleMouseMove)
    }, [])

    return (
        <>
            {/* Dynamic Background Parallax Blobs */}
            <motion.div
                animate={{ x: mousePosition.x * 2, y: mousePosition.y * 2 }}
                className="fixed top-1/4 left-1/4 w-[40rem] h-[40rem] bg-accent/10 rounded-full blur-[120px] -z-10 pointer-events-none"
            />
            <motion.div
                animate={{ x: -mousePosition.x * 3, y: -mousePosition.y * 3 }}
                className="fixed bottom-1/4 right-1/4 w-[30rem] h-[30rem] bg-indigo-200/20 rounded-full blur-[100px] -z-10 pointer-events-none"
            />

            {/* Header */}
            <motion.header
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-primary/70 backdrop-blur-md border-b border-white/40 shadow-sm' : 'bg-transparent'
                    }`}
            >
                <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-2 group cursor-pointer">
                        <div className="w-8 h-8 rounded-lg bg-textPrimary text-primary flex items-center justify-center transition-transform group-hover:rotate-6 shadow-md">
                            <Briefcase size={16} strokeWidth={2.5} />
                        </div>
                        <span className="font-medium text-lg tracking-tight">JobTailor</span>
                    </div>

                    <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-textPrimary-light">
                        <a href="#about" className="hover:text-textPrimary transition-colors relative after:absolute after:bottom-0 after:left-0 after:w-full after:h-[1px] after:bg-textPrimary after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left">About</a>
                        <a href="#features" className="hover:text-textPrimary transition-colors relative after:absolute after:bottom-0 after:left-0 after:w-full after:h-[1px] after:bg-textPrimary after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left">Features</a>
                        <a href="#pricing" className="hover:text-textPrimary transition-colors relative after:absolute after:bottom-0 after:left-0 after:w-full after:h-[1px] after:bg-textPrimary after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left">Pricing</a>
                    </nav>

                    <div className="flex items-center gap-4 text-sm font-medium">
                        <button className="text-textPrimary-light hover:text-textPrimary transition-colors px-4 py-2">Log In</button>
                        <button className="bg-textPrimary text-primary px-5 py-2.5 rounded-full hover:bg-textPrimary/90 transition-all hover:shadow-lg hover:-translate-y-[1px] duration-200 active:scale-95 flex items-center gap-2">
                            Sign Up
                        </button>
                    </div>
                </div>
            </motion.header>

            <main className="flex-1 pt-32 pb-20">
                {/* Hero Section */}
                <section className="relative px-6 min-h-[70vh] flex flex-col items-center justify-center text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                        className="glass-card max-w-4xl w-full p-12 md:p-20 rounded-[2rem] relative overflow-hidden"
                    >
                        {/* Inner glow */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-accent/5 rounded-full blur-3xl pointer-events-none" />

                        <motion.h1
                            className="text-5xl md:text-7xl font-semibold tracking-[-0.03em] leading-tight mb-6 text-textPrimary"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2, duration: 0.8 }}
                        >
                            Land your next role <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-textPrimary to-textPrimary/50">beautifully.</span>
                        </motion.h1>

                        <motion.p
                            className="text-lg md:text-xl text-textPrimary-light mb-10 max-w-xl mx-auto font-light leading-relaxed"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.4, duration: 0.8 }}
                        >
                            Track your job hunt, tailor your applications, and stay calm doing it. A workspace designed for peace in progress.
                        </motion.p>

                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.6, duration: 0.8 }}
                            className="flex flex-col sm:flex-row items-center justify-center gap-4"
                        >
                            <button className="group relative bg-[#F4F4F5] hover:bg-white text-textPrimary border border-[#E4E4E7] px-8 py-4 rounded-full font-medium transition-all duration-300 hover:shadow-xl hover:shadow-accent/10 hover:-translate-y-1 active:scale-95 flex items-center gap-2 overflow-hidden w-full sm:w-auto overflow-hidden">
                                <span className="relative z-10 flex items-center gap-2">Start Free <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" /></span>
                                <div className="absolute inset-0 bg-gradient-to-r from-accent/0 via-accent/10 to-accent/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 w-[200%] -translate-x-[50%] group-hover:translate-x-[0%]"></div>
                            </button>
                            <span className="text-sm text-textPrimary-light mt-4 sm:mt-0 px-4">
                                Complete your setup to unlock your theme.
                            </span>
                        </motion.div>
                    </motion.div>
                </section>

                {/* Visual Showcase (Dashboard Preview mockup) */}
                <section className="px-6 py-12 -mt-16 md:-mt-24 relative z-10 perspective-[1000px]">
                    <motion.div
                        initial={{ opacity: 0, rotateX: 10, y: 100 }}
                        whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
                        viewport={{ once: true, margin: "-100px" }}
                        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                        className="max-w-5xl mx-auto aspect-[16/9] glass-panel rounded-2xl border border-white/60 shadow-2xl overflow-hidden relative"
                    >
                        {/* Fake UI Elements for Dashboard Preview */}
                        <div className="absolute inset-0 bg-primary/40 p-4 sm:p-8 flex gap-6">
                            {/* Sidebar */}
                            <div className="w-48 hidden sm:flex flex-col gap-4">
                                <div className="w-20 h-4 bg-black/10 rounded-full mb-4"></div>
                                {[...Array(5)].map((_, i) => (
                                    <div key={i} className="w-full h-8 bg-black/5 rounded-lg"></div>
                                ))}
                            </div>
                            {/* Main Content */}
                            <div className="flex-1 rounded-xl bg-white/70 shadow-sm border border-black/5 p-6 flex flex-col gap-6">
                                <div className="flex justify-between items-center">
                                    <div className="w-40 h-6 bg-black/10 rounded-md"></div>
                                    <div className="w-20 h-8 bg-black/5 rounded-full"></div>
                                </div>
                                {/* Kanban boards */}
                                <div className="flex-1 grid grid-cols-3 gap-6">
                                    {[...Array(3)].map((_, i) => (
                                        <div key={i} className="bg-black/[0.03] rounded-xl p-4 flex flex-col gap-3">
                                            <div className="w-24 h-4 bg-black/10 rounded-full mb-2"></div>
                                            <div className="h-24 bg-white rounded-lg shadow-sm border border-black/5 p-3 flex flex-col justify-end">
                                                <div className="w-16 h-2 bg-black/10 rounded-full"></div>
                                            </div>
                                            {i === 0 && <div className="h-24 bg-white rounded-lg shadow-sm border border-black/5 p-3 flex flex-col justify-end">
                                                <div className="w-20 h-2 bg-black/10 rounded-full"></div>
                                            </div>}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                        {/* Gradient overlay for mystery */}
                        <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-transparent to-transparent"></div>
                    </motion.div>
                </section>

                {/* Feature Cards Carousel (Static Grid for purity) */}
                <section id="features" className="py-24 px-6 max-w-6xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-medium tracking-tight text-textPrimary mb-4">Crafted for flow</h2>
                        <p className="text-textPrimary-light">Everything you need, nothing you don't. A quiet workspace.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {featureCards.map((feat, index) => (
                            <motion.div
                                key={index}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: "-50px" }}
                                transition={{ duration: 0.6, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
                                className="glass-card group p-8 rounded-[1.5rem] hover:-translate-y-2 transition-transform duration-500 hover:shadow-2xl hover:shadow-accent/5"
                            >
                                <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center text-accent mb-6 group-hover:scale-110 group-hover:bg-accent/20 transition-all duration-300">
                                    <feat.icon size={24} strokeWidth={1.5} />
                                </div>
                                <h3 className="text-xl font-medium mb-3 text-textPrimary">{feat.title}</h3>
                                <p className="text-sm font-light text-textPrimary-light leading-relaxed">
                                    {feat.description}
                                </p>
                            </motion.div>
                        ))}
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="border-t border-black/5 bg-primary/30 backdrop-blur-sm py-12 px-6">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-2 opacity-50 hover:opacity-100 transition-opacity duration-300 cursor-pointer">
                        <Briefcase size={16} strokeWidth={2.5} />
                        <span className="font-medium text-sm">JobTailor</span>
                    </div>

                    <div className="flex gap-8 text-sm text-textPrimary-light font-light">
                        <a href="#" className="hover:text-textPrimary hover:underline decoration-1 underline-offset-4 transition-all">Privacy</a>
                        <a href="#" className="hover:text-textPrimary hover:underline decoration-1 underline-offset-4 transition-all">Terms</a>
                        <a href="#" className="hover:text-textPrimary hover:underline decoration-1 underline-offset-4 transition-all">Twitter</a>
                    </div>

                    <p className="text-xs text-textPrimary-light/60">
                        Made with intention <span className="mx-1">·</span> Built for flow.
                    </p>
                </div>
            </footer>
        </>
    )
}
