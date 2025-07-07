
import Image from "next/image";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { OnboardingForm } from "@/components/partner/onboarding-form";
import { BadgeCheck, BarChart, ChefHat, Rocket, ShoppingCart, Users, Zap } from "lucide-react";
import Link from "next/link";

const features = [
  {
    icon: <ShoppingCart className="h-8 w-8 text-primary" />,
    title: "Real-Time Order Management",
    description: "Accept, track, and manage incoming orders instantly from a single, intuitive dashboard.",
  },
  {
    icon: <BarChart className="h-8 w-8 text-primary" />,
    title: "Revenue Insights",
    description: "Access powerful analytics to understand your sales, top-selling items, and customer trends.",
  },
  {
    icon: <Zap className="h-8 w-8 text-primary" />,
    title: "Effortless Menu Updates",
    description: "Easily add, edit, and manage your menu items, including daily specials and availability.",
  },
  {
    icon: <Users className="h-8 w-8 text-primary" />,
    title: "Dedicated Delivery Fleet",
    description: "Leverage our network of reliable delivery agents to get your food to customers quickly.",
  },
];

const faqs = [
  {
    question: "What is the commission rate?",
    answer: "We believe in fair partnerships. For our early partners, we offer a highly competitive commission rate of just 12%, significantly lower than industry standards. This allows you to keep more of your hard-earned revenue.",
  },
  {
    question: "How do I get paid?",
    answer: "Payouts are simple and automated. Your earnings are calculated weekly and transferred directly to your registered bank account every Tuesday, ensuring you have a predictable cash flow.",
  },
  {
    question: "Can I manage my menu myself?",
    answer: "Absolutely! Our restaurant dashboard gives you full control to update your menu, change prices, mark items as out of stock, and add new dishes whenever you like. The changes reflect in the app instantly.",
  },
  {
    question: "What support do you offer?",
    answer: "We provide dedicated support for our restaurant partners. You'll have access to a support manager for any technical or operational issues, as well as a comprehensive help center.",
  },
];

export default function PartnerWithUsPage() {
  return (
    <div className="bg-background">
      {/* Hero Section */}
      <section className="py-20 md:py-28 bg-gradient-to-br from-primary/10 via-background to-background">
        <div className="container text-center">
          <BadgeCheck className="h-16 w-16 md:h-20 md:w-20 mx-auto mb-6 text-primary" />
          <h1 className="text-4xl md:text-6xl font-bold font-headline mb-6 text-primary">
            Partner with SwiftBites & Grow Your Business
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-3xl mx-auto">
            Join hundreds of local restaurants reaching new customers and increasing their revenue. Our platform provides the tools and support you need to thrive in the digital age.
          </p>
          <div className="flex justify-center gap-4">
            <Button size="lg" asChild>
              <a href="#register">Register Your Restaurant</a>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <a href="#features">Learn More</a>
            </Button>
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-12 bg-secondary/30">
        <div className="container">
          <p className="text-center text-sm font-semibold text-muted-foreground tracking-wider uppercase">
            TRUSTED BY OVER 100+ RESTAURANTS IN THE CITY
          </p>
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 items-center justify-items-center opacity-60">
             {/* Placeholder logos */}
             <ChefHat className="h-12 w-12" />
             <ChefHat className="h-12 w-12" />
             <ChefHat className="h-12 w-12" />
             <ChefHat className="h-12 w-12" />
             <ChefHat className="h-12 w-12 hidden lg:block" />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold font-headline text-primary">Everything You Need to Succeed</h2>
            <p className="text-lg text-muted-foreground mt-4">
              Our platform is more than just a delivery service. We provide a powerful suite of tools designed to help you operate efficiently and grow your brand.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="text-center shadow-lg hover:shadow-xl transition-shadow">
                <CardHeader>
                  <div className="mx-auto bg-primary/10 rounded-full h-16 w-16 flex items-center justify-center">
                    {feature.icon}
                  </div>
                </CardHeader>
                <CardContent>
                  <h3 className="text-xl font-semibold font-headline mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

       {/* Demo/Dashboard Image Section */}
      <section className="py-20 bg-secondary/30">
        <div className="container">
            <div className="text-center max-w-2xl mx-auto mb-12">
                <h2 className="text-3xl font-bold font-headline text-primary">Your Command Center</h2>
                <p className="text-lg text-muted-foreground mt-4">
                    Take a glimpse at the powerful dashboard that puts you in control of your online business.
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

      {/* Onboarding Form Section */}
      <section id="register" className="py-20 bg-background">
        <div className="container grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <Rocket className="h-12 w-12 text-primary mb-4" />
            <h2 className="text-3xl font-bold font-headline text-primary">Ready to Reach More Customers?</h2>
            <p className="text-lg text-muted-foreground mt-4 mb-8">
              Fill out the form to get started. Our team will review your application and get in touch within 24 hours to complete your onboarding. Let's grow together!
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

    </div>
  );
}

    