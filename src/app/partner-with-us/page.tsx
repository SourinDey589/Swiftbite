
import Image from "next/image";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OnboardingForm } from "@/components/partner/onboarding-form";
import { ArrowRight, BadgeCheck, Mail, MessageSquare, Rocket } from "lucide-react";

const benefits = [
    { title: "More Profit", description: "Keep up to 30% more of your revenue than other platforms thanks to our low-fee model." },
    { title: "Complete Control", description: "Manage your menu, orders, hours, and status directly from your dashboard." },
    { title: "No Delivery Hassle", description: "We handle delivery once the food is ready – no drivers needed on your end." },
    { title: "Insights & Reports", description: "Track earnings, top dishes, and delivery status in real time." },
    { title: "Flexible Setup", description: "Whether you’re a small café or a large kitchen, you can customize everything." },
    { title: "Trusted Support", description: "A dedicated account manager helps you succeed from day one." },
];

const howItWorksSteps = [
    { number: 1, title: "Apply to Join", description: "Fill out a quick application form and tell us about your restaurant." },
    { number: 2, title: "Get Verified & Set Up", description: "We verify your FSSAI info, help upload your menu, and activate your dashboard." },
    { number: 3, title: "Start Receiving Orders", description: "Accept orders, mark them as ready — our delivery agents take over from there." }
];

const testimonials = [
    { quote: "We cut our commission fees in half and gained full control over our menu. SwiftBites is a no-brainer.", author: "Rohit Mehra, Spice & Soul, Delhi" },
    { quote: "Finally a platform that cares about local restaurants. We saw 25% more orders in just two weeks.", author: "Shalini K., Masala Junction, Bengaluru" }
];

const faqs = [
  {
    question: "How much does it cost to join?",
    answer: "Nothing! Onboarding is 100% free.",
  },
  {
    question: "Do I need to arrange my own delivery agents?",
    answer: "No — SwiftBites assigns trained agents once your order is ready.",
  },
  {
    question: "Can I control my prices and menu?",
    answer: "Absolutely. You manage everything via your partner dashboard.",
  },
  {
    question: "What if I have multiple branches?",
    answer: "You can register each location and manage them under a single account.",
  },
];


export default function PartnerWithUsPage() {
    return (
        <div className="bg-background text-foreground">
            {/* Hero Section */}
            <section className="py-20 md:py-28 bg-gradient-to-br from-primary/10 via-background to-background text-center">
                <div className="container">
                    <h1 className="text-4xl md:text-5xl font-bold font-headline mb-4 text-primary">More Orders. Less Commission. Full Control.</h1>
                    <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-3xl mx-auto">
                        Grow your restaurant with the next-gen food delivery platform designed for your success.
                    </p>
                    <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-sm text-muted-foreground mb-10">
                        <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-green-500" /> Lower commission fees</span>
                        <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-green-500" /> Free delivery support</span>
                        <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-green-500" /> Real-time order control</span>
                        <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-green-500" /> Fast onboarding</span>
                    </div>
                    <Button size="lg" asChild>
                        <a href="#register">Join Now – It’s Free & Easy <ArrowRight className="ml-2 h-5 w-5" /></a>
                    </Button>
                </div>
            </section>

            {/* What is SwiftBites? Section */}
            <section className="py-20 bg-secondary/30">
                <div className="container text-center max-w-4xl mx-auto">
                     <Rocket className="h-12 w-12 text-accent mx-auto mb-4" />
                    <h2 className="text-3xl font-bold font-headline mb-4 text-primary">What is SwiftBites?</h2>
                    <p className="text-lg text-muted-foreground mb-6">
                        SwiftBites is a modern, full-featured food delivery platform built to help local restaurants grow online sales, manage operations with ease, and keep more of their earnings. Unlike big food apps that take large commissions, we work with you as a partner — not just a vendor.
                    </p>
                     <p className="text-lg text-muted-foreground font-semibold">
                        No hidden fees. No long contracts. Full transparency.
                    </p>
                    <Button size="lg" variant="outline" className="mt-8" asChild>
                       <a href="#register">Start Your Free Registration</a>
                    </Button>
                </div>
            </section>

            {/* Why Partner With Us? Section */}
            <section id="features" className="py-20">
                <div className="container">
                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <h2 className="text-3xl font-bold font-headline text-primary">Why Partner With Us?</h2>
                    </div>
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {benefits.map((benefit, index) => (
                            <Card key={index} className="text-left shadow-lg hover:shadow-xl transition-shadow border-0 bg-card">
                                <CardHeader>
                                    <CardTitle className="font-headline">{benefit.title}</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-muted-foreground">{benefit.description}</p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

             {/* How It Works Section */}
            <section className="py-20 bg-secondary/30">
                <div className="container">
                    <div className="text-center max-w-2xl mx-auto mb-16">
                         <h2 className="text-3xl font-bold font-headline text-primary">How It Works – In Just 3 Steps</h2>
                    </div>
                    <div className="grid md:grid-cols-3 gap-8 text-center relative">
                         {/* Dashed line connecting steps */}
                        <div className="hidden md:block absolute top-1/2 left-0 w-full h-px -translate-y-12">
                            <svg width="100%" height="2">
                                <line x1="0" y1="1" x2="100%" y2="1" strokeWidth="2" stroke="hsl(var(--border))" strokeDasharray="8 8" />
                            </svg>
                        </div>
                        {howItWorksSteps.map((step, index) => (
                             <div key={index} className="flex flex-col items-center p-6 z-10">
                                <div className="h-16 w-16 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-2xl font-bold font-headline mb-4 border-4 border-background">{step.number}</div>
                                <h3 className="text-xl font-semibold mb-2 font-headline">{step.title}</h3>
                                <p className="text-muted-foreground">{step.description}</p>
                            </div>
                        ))}
                    </div>
                    <p className="text-center mt-8 text-xl font-semibold text-primary font-headline">You cook. We connect. They enjoy.</p>
                </div>
            </section>
            
            {/* Sneak Peek Section */}
            <section className="py-20">
                <div className="container">
                    <div className="text-center max-w-2xl mx-auto mb-12">
                        <h2 className="text-3xl font-bold font-headline text-primary">Your Restaurant Dashboard – A Sneak Peek</h2>
                        <p className="text-lg text-muted-foreground mt-4">
                           Built for simplicity. Optimized for results. Manage live orders, your menu, hours, earnings, and status updates—all in one place.
                        </p>
                    </div>
                    <div className="relative aspect-video max-w-4xl mx-auto">
                        <Image 
                            src="https://images.pexels.com/photos/5926382/pexels-photo-5926382.jpeg"
                            alt="Restaurant Dashboard UI"
                            layout="fill"
                            objectFit="cover"
                            className="rounded-xl shadow-2xl border-4 border-white"
                            data-ai-hint="dashboard laptop"
                        />
                    </div>
                </div>
            </section>

             {/* Testimonials Section */}
            <section className="py-20 bg-secondary/30">
                <div className="container max-w-4xl mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-bold font-headline text-primary">What Our Partners Say</h2>
                    </div>
                    <div className="grid md:grid-cols-2 gap-8">
                        {testimonials.map((testimonial, index) => (
                            <Card key={index} className="bg-card border-0 shadow-lg">
                                <CardContent className="p-6">
                                    <p className="text-muted-foreground italic mb-4">“{testimonial.quote}”</p>
                                    <p className="font-semibold text-primary">{testimonial.author}</p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

             {/* Onboarding Form Section */}
            <section id="register" className="py-20 bg-background">
                <div className="container grid lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <Rocket className="h-12 w-12 text-primary mb-4" />
                        <h2 className="text-3xl font-bold font-headline text-primary">Ready to Get Started?</h2>
                        <p className="text-lg text-muted-foreground mt-4 mb-8">
                            Your customers are waiting. Let’s get your restaurant online, fast. Fill out the partnership form—it takes less than 3 minutes. No fees. No pressure.
                        </p>
                    </div>
                    <Card className="shadow-2xl">
                        <CardHeader>
                            <CardTitle className="text-2xl font-headline">Become a SwiftBites Partner</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <OnboardingForm />
                        </CardContent>
                    </Card>
                </div>
            </section>

             {/* FAQ Section */}
            <section className="py-20 bg-secondary/30">
                <div className="container max-w-3xl mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl font-bold font-headline text-primary">Frequently Asked Questions</h2>
                    </div>
                    <Accordion type="single" collapsible className="w-full">
                        {faqs.map((faq, index) => (
                            <AccordionItem key={index} value={`item-${index}`}>
                                <AccordionTrigger className="text-lg font-semibold text-left">{faq.question}</AccordionTrigger>
                                <AccordionContent className="text-base text-muted-foreground">{faq.answer}</AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </section>

            {/* Final Contact Section */}
             <section className="py-20 bg-primary text-primary-foreground">
                <div className="container text-center">
                    <h2 className="text-3xl md:text-4xl font-bold font-headline mb-4">We’re Committed to Your Growth</h2>
                    <p className="text-lg md:text-xl mb-8 max-w-3xl mx-auto">
                        Whether you’re starting out or scaling up, we provide the tools, delivery support, and platform you need to thrive.
                    </p>
                     <Button size="lg" variant="secondary" asChild>
                        <a href="#register">Partner With Us Today – It’s Free</a>
                    </Button>
                    <div className="mt-10 flex flex-wrap justify-center items-center gap-x-8 gap-y-4">
                        <Link href="mailto:restaurant-onboard@swiftbites.com" className="flex items-center gap-2 hover:underline"><Mail className="h-5 w-5" /> restaurant-onboard@swiftbites.com</Link>
                        <Link href="https://wa.me/1234567890" target="_blank" className="flex items-center gap-2 hover:underline"><MessageSquare className="h-5 w-5" /> WhatsApp Us Now</Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
