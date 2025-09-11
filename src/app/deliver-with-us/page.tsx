
import Image from "next/image";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { AgentOnboardingForm } from "@/components/partner/agent-onboarding-form";
import { ArrowRight, BadgeCheck, DollarSign, Clock, Map } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AgentHero from "@/components/Assets/delivery-agent-hero-section.png";

const benefits = [
    { title: "Earn On Your Schedule", description: "Work when you want, for as long as you want. You are your own boss." },
    { title: "Competitive Pay", description: "Get a competitive base pay for every delivery, plus keep 100% of your tips." },
    { title: "Weekly Payouts", description: "Get your earnings transferred directly to your bank account every week." },
    { title: "Live Support", description: "Our support team is always ready to help you with any issues on the road." },
    { title: "Track Your Earnings", description: "See your earnings in real-time and track your performance in the agent app." },
    { title: "Be a Local Hero", description: "You are the vital link connecting local restaurants with hungry customers." },
];

const faqs = [
  {
    question: "What are the requirements to become a delivery agent?",
    answer: "You need to be at least 18 years old, have a valid driver's license, a smartphone (iOS or Android), and a reliable vehicle (bike, scooter, or car) with valid insurance.",
  },
  {
    question: "How and when do I get paid?",
    answer: "Payments are made weekly via direct deposit to your bank account. You can track your earnings in the agent app at any time.",
  },
  {
    question: "Do I need my own vehicle?",
    answer: "Yes, you will need your own scooter, bike, or car. Please ensure it is well-maintained and insured.",
  },
  {
    question: "Can I choose my own hours?",
    answer: "Absolutely. You can log in to the app and start accepting deliveries whenever you want. There are no minimum hours required.",
  },
];


export default function DeliverWithUsPage() {
    return (
        <div className="bg-background text-foreground">
            {/* Hero Section */}
            <section className="py-20 md:py-28 bg-gradient-to-br from-secondary to-primary text-center">
                <div className="container">
                    <h1 className="text-4xl md:text-5xl font-bold font-headline mb-4 text-white">Ride with SwiftBites. Earn with Freedom.</h1>
                    <p className="text-lg md:text-xl text-primary-foreground/80 mb-8 max-w-3xl mx-auto">
                        Become a delivery partner and turn your time into money. Enjoy flexible hours, competitive pay, and be a vital part of your community.
                    </p>
                    <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-sm text-primary-foreground/80 mb-10">
                        <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-green-300" /> Flexible Hours</span>
                        <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-green-300" /> Weekly Payments</span>
                        <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-green-300" /> Keep 100% of Tips</span>
                    </div>
                    <Button size="lg" variant="secondary" asChild>
                        <a href="#apply">Start Earning Now <ArrowRight className="ml-2 h-5 w-5" /></a>
                    </Button>
                </div>
            </section>

             {/* Why Partner With Us? Section */}
            <section id="features" className="py-20">
                <div className="container">
                    <div className="text-center max-w-2xl mx-auto mb-16">
                        <h2 className="text-3xl font-bold font-headline text-primary">Why Deliver with SwiftBites?</h2>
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
            
            {/* Sneak Peek Section */}
            <section className="py-20 bg-secondary/30">
                <div className="container grid lg:grid-cols-2 gap-12 items-center">
                     <div className="relative aspect-square max-w-lg mx-auto">
                        <Image 
                            src={AgentHero}
                            alt="SwiftBites Delivery Agent App Interface"
                            layout="fill"
                            objectFit="contain"
                            className="drop-shadow-2xl"
                            data-ai-hint="delivery app mobile"
                        />
                    </div>
                    <div className="text-center lg:text-left">
                        <h2 className="text-3xl font-bold font-headline text-primary">Your Command Center</h2>
                        <p className="text-lg text-muted-foreground mt-4 mb-8">
                           Our agent app is designed to make your life easier. Find available orders, navigate with built-in maps, and track your earnings—all in one simple interface.
                        </p>
                        <div className="space-y-4 text-left max-w-md mx-auto lg:mx-0">
                           <div className="flex items-start gap-4"><Map className="h-6 w-6 text-primary mt-1 shrink-0" /><p><strong>Smart Navigation:</strong> Integrated maps to guide you from pickup to drop-off.</p></div>
                           <div className="flex items-start gap-4"><Clock className="h-6 w-6 text-primary mt-1 shrink-0" /><p><strong>Real-time Updates:</strong> Get instant notifications for new orders and status changes.</p></div>
                           <div className="flex items-start gap-4"><DollarSign className="h-6 w-6 text-primary mt-1 shrink-0" /><p><strong>Transparent Earnings:</strong> See exactly how much you've earned after every delivery.</p></div>
                        </div>
                    </div>
                </div>
            </section>

             {/* Onboarding Form Section */}
            <section id="apply" className="py-20 bg-background">
                <div className="container grid lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <h2 className="text-3xl font-bold font-headline text-primary">Ready to Hit the Road?</h2>
                        <p className="text-lg text-muted-foreground mt-4 mb-8">
                           Join our growing team of delivery partners. The application is quick and easy, and you could be on the road earning in no time.
                        </p>
                    </div>
                    <AgentOnboardingForm />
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
        </div>
    );
}
