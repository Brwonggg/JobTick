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

// --- Icons for Features & Pricing ---
const CheckIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-emerald-500">
        <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
)

const workflowSteps = [
    {
        num: "1",
        title: "Add Job",
        desc: "Save jobs from any board with one click"
    },
    {
        num: "2",
        title: "Tailor Resume",
        desc: "Smart ATS keywords matching"
    },
    {
        num: "3",
        title: "Track Progress",
        desc: "Kanban pipelines with drag-and-drop"
    }
]

export default function Home() {
    const [scrolled, setScrolled] = useState(false)
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
    const [isYearly, setIsYearly] = useState(false)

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

                {/* Workflow Split Section */}
                <section className="py-32 px-6 max-w-6xl mx-auto relative cursor-default">
                    <div className="grid md:grid-cols-2 gap-16 items-start">
                        {/* Left Side: Header & Text */}
                        <motion.div 
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true, margin: "-100px" }}
                            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            className="pt-10 md:sticky md:top-32"
                        >
                            <p className="text-xs uppercase tracking-[0.2em] font-medium text-textPrimary-light mb-6">Built around your workflow</p>
                            <h2 className="text-4xl md:text-[3.5rem] font-medium leading-[1.1] tracking-[-0.02em] text-[#111] mb-12 max-w-sm">
                                Everything connects. Nothing slows you down.
                            </h2>

                            <div className="space-y-8 mt-16 max-w-sm hidden md:block">
                                <div className="flex items-center gap-4 text-textPrimary-light">
                                    <div className="w-10 h-10 rounded-xl bg-black/[0.03] flex items-center justify-center">
                                        <LayoutDashboard size={18} />
                                    </div>
                                    <span className="font-light">Kanban pipelines with drag-and-drop</span>
                                </div>
                                <div className="flex items-center gap-4 text-textPrimary-light">
                                    <div className="w-10 h-10 rounded-xl bg-black/[0.03] flex items-center justify-center">
                                        <Briefcase size={18} />
                                    </div>
                                    <span className="font-light">Tasks connected to jobs</span>
                                </div>
                                <div className="flex items-center gap-4 text-textPrimary-light">
                                    <div className="w-10 h-10 rounded-xl bg-black/[0.03] flex items-center justify-center">
                                        <Layers size={18} />
                                    </div>
                                    <span className="font-light">Smart ATS resume building</span>
                                </div>
                                <div className="flex items-center gap-4 text-textPrimary-light">
                                    <div className="w-10 h-10 rounded-xl bg-black/[0.03] flex items-center justify-center">
                                        <CheckIcon />
                                    </div>
                                    <span className="font-light">Modern backend architecture</span>
                                </div>
                            </div>
                        </motion.div>

                        {/* Right Side: Step-by-step Cards */}
                        <div className="relative">
                            {/* Connecting Line */}
                            <div className="absolute left-[27px] top-12 bottom-12 w-[1px] bg-gradient-to-b from-transparent via-[#E4E4E7] to-transparent hidden sm:block"></div>
                            
                            <div className="space-y-6">
                                {workflowSteps.map((step, idx) => (
                                    <motion.div 
                                        key={idx}
                                        initial={{ opacity: 0, y: 20 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, margin: "-100px" }}
                                        transition={{ duration: 0.6, delay: idx * 0.15, ease: [0.16, 1, 0.3, 1] }}
                                        className="flex items-start gap-4 sm:gap-6 group"
                                    >
                                        <div className="shrink-0 w-14 h-14 rounded-full border border-[#E4E4E7] bg-white text-textPrimary-light flex items-center justify-center text-lg font-medium shadow-sm relative z-10 transition-colors duration-300 group-hover:border-textPrimary group-hover:text-textPrimary">
                                            {step.num}
                                        </div>
                                        <div className="flex-1 bg-white border border-[#E4E4E7] rounded-2xl p-6 md:p-8 hover:shadow-xl hover:shadow-black/5 hover:border-black/10 transition-all duration-300 group-hover:-translate-y-1">
                                            <h3 className="text-[#111] font-medium text-lg mb-1">{step.title}</h3>
                                            <p className="text-textPrimary-light text-sm font-light">{step.desc}</p>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </div>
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

                {/* Pricing Section */}
                <section id="pricing" className="py-32 px-6 max-w-6xl mx-auto cursor-default">
                    <div className="text-center mb-16">
                        <motion.h2 
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            className="text-4xl md:text-5xl font-medium tracking-[-0.02em] text-[#111] mb-4"
                        >
                            Simple, transparent pricing.
                        </motion.h2>
                        <motion.p 
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.1 }}
                            className="text-lg text-textPrimary-light font-light"
                        >
                            Start free, upgrade when you're ready.
                        </motion.p>

                        {/* Toggle */}
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.2 }}
                            className="flex items-center justify-center mt-12"
                        >
                            <div className="bg-[#F4F4F5] p-1.5 rounded-full flex items-center relative shadow-sm border border-[#E4E4E7]">
                                <button 
                                    onClick={() => setIsYearly(false)}
                                    className={`relative z-10 px-6 py-2 rounded-full text-sm font-medium transition-colors duration-300 w-28 ${!isYearly ? 'text-white' : 'text-textPrimary-light hover:text-textPrimary'}`}
                                >
                                    Monthly
                                </button>
                                <button 
                                    onClick={() => setIsYearly(true)}
                                    className={`relative z-10 px-6 py-2 rounded-full text-sm font-medium transition-colors duration-300 w-36 flex items-center justify-center gap-2 border-[1.5px] border-transparent ${isYearly ? 'text-white' : 'text-emerald-500 hover:text-emerald-600'}`}
                                >
                                    Yearly <span className={isYearly ? 'text-white/80' : 'text-emerald-400'}>-20%</span>
                                </button>
                                {/* Active pill background */}
                                <div 
                                    className={`absolute top-1.5 bottom-1.5 w-28 bg-[#111] rounded-full transition-transform duration-300 ease-[0.16,1,0.3,1] shadow-md`}
                                    style={{ transform: isYearly ? 'translateX(100px)' : 'translateX(0)' }}
                                />
                            </div>
                        </motion.div>
                    </div>

                    {/* Pricing Cards */}
                    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto mt-8">
                        {/* Starter Plan */}
                        <motion.div 
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6 }}
                            className="bg-[#FAFAFA] border border-[#E4E4E7] rounded-3xl p-10 flex flex-col transition-all duration-300 hover:shadow-xl hover:border-black/5"
                        >
                            <h3 className="text-xl font-medium text-[#111] mb-2">Starter</h3>
                            <div className="flex items-end gap-1 mb-8">
                                <span className="text-5xl font-semibold tracking-[-0.04em] text-[#111]">$0</span>
                                <span className="text-textPrimary-light font-light mb-1">/forever</span>
                            </div>

                            <ul className="space-y-4 mb-10 flex-1">
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> Up to 50 tracked jobs
                                </li>
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> Basic resume tailoring
                                </li>
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> Standard templates
                                </li>
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> Email support
                                </li>
                            </ul>

                            <button className="w-full bg-[#f4f4f5] text-[#111] hover:bg-white border border-[#E4E4E7] font-medium py-4 rounded-2xl transition-all duration-300 hover:shadow-sm active:scale-[0.98]">
                                Get started
                            </button>
                        </motion.div>

                        {/* Pro Plan */}
                        <motion.div 
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: 0.1 }}
                            className="bg-white border-2 border-[#111] rounded-3xl p-10 flex flex-col relative shadow-xl shadow-black/5 transform md:-translate-y-4 transition-all duration-300 hover:-translate-y-6"
                        >
                            {/* Most Popular Badge */}
                            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-[#111] text-white text-xs font-medium px-4 py-1.5 rounded-full shadow-lg">
                                Most popular
                            </div>

                            <h3 className="text-xl font-medium text-[#111] mb-2">Pro</h3>
                            <div className="flex items-end gap-1 mb-8">
                                <span className="text-5xl font-semibold tracking-[-0.04em] text-[#111]">
                                    ${isYearly ? '23' : '29'}
                                </span>
                                <span className="text-textPrimary-light font-light mb-1">/month</span>
                            </div>

                            <ul className="space-y-4 mb-10 flex-1">
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> <span className="font-medium">Unlimited</span> tracked jobs
                                </li>
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> Advanced AI resume tailoring
                                </li>
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> Cover letter generation
                                </li>
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> Priority support
                                </li>
                                <li className="flex items-center gap-3 text-sm text-[#111] font-light">
                                    <CheckIcon /> Advanced analytics
                                </li>
                            </ul>

                            <button className="w-full bg-[#111] text-white hover:bg-black/90 font-medium py-4 rounded-2xl transition-all duration-300 shadow-md hover:shadow-lg active:scale-[0.98]">
                                Get started
                            </button>
                        </motion.div>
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
