'use client'

import * as React from 'react'
import { motion } from 'framer-motion'
import {
  Mail,
  Phone,
  MapPin,
  Send,
  Instagram,
  MessageCircle,
  ChevronDown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { useLanguage } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { csrfFetch } from '@/lib/csrf-fetch'

const contactInfo = [
  {
    icon: Mail,
    labelEn: 'Email',
    labelAr: 'البريد الإلكتروني',
    value: 'astaar.hijab@gmail.com',
    href: 'mailto:astaar.hijab@gmail.com',
  },
  {
    icon: Phone,
    labelEn: 'Phone',
    labelAr: 'الهاتف',
    value: '+20 122 361 8815',
    href: 'tel:+201223618815',
  },
  {
    icon: MapPin,
    labelEn: 'Address',
    labelAr: 'العنوان',
    valueEn: 'Mohamed Attia St., Mandara Qibli, Alexandria, Egypt',
    valueAr: 'الإسكندرية، المندرة قبلي، شارع محمد عطية',
  },
]

const socialLinks = [
  { name: 'Instagram', icon: Instagram, href: 'https://www.instagram.com/storeaboanas' },
  { name: 'WhatsApp', icon: MessageCircle, href: 'https://wa.me/201223618815' },
]

const faqItems = [
  {
    questionEn: 'What is ASTAR Abu Anas?',
    questionAr: 'ما هو استار أبو أنس؟',
    answerEn: 'ASTAR Abu Anas (ASTAR Hijab) is the online store of the Abu Anas modest-clothing shop in Mandara Qibli, Alexandria. We sell abayas, ednaa, niqab and modest dresses from our real shop stock, with cash on delivery across Egypt.',
    answerAr: 'استار أبو أنس (استار حجاب) هو المتجر الإلكتروني لمحل أبو أنس لملابس المحجبات في المندرة قبلي بالإسكندرية. بنبيع عبايات وإدناء ونقاب وفساتين محتشمة من مخزون محلنا الحقيقي، بالدفع عند الاستلام والتوصيل داخل مصر.',
  },
  {
    questionEn: 'What are your shipping options?',
    questionAr: 'ما هي خيارات الشحن المتاحة؟',
    answerEn: 'Delivery inside Alexandria costs EGP 50. For other governorates there is no fixed price; we confirm the shipping cost with you before dispatch, and nothing ships before you approve the final total.',
    answerAr: 'التوصيل داخل الإسكندرية 50 جنيه. لباقي المحافظات مفيش سعر شحن ثابت، بنحدد التكلفة حسب المحافظة والعنوان ونؤكدها معكِ قبل الإرسال، ومفيش شحن قبل موافقتك على الإجمالي النهائي.',
  },
  {
    questionEn: 'What is your return policy?',
    questionAr: 'ما هي سياسة الإرجاع؟',
    answerEn: 'You may request a return or exchange within 14 days from the purchase date, as long as the item is in its original, unused condition with its tags and packaging where applicable. Message us on WhatsApp to arrange it; the exchange or refund is arranged after inspection, and any shipping cost is confirmed before anything is sent back.',
    answerAr: 'يمكنكِ طلب الإرجاع أو الاستبدال خلال 14 يومًا من تاريخ الشراء، بشرط أن يكون المنتج في حالته الأصلية غير مستخدم ومعه التيكت والتغليف إن وجد. كلمينا واتساب للترتيب، ويتم الاستبدال أو رد القيمة بعد فحص المنتج، ونؤكد أي تكلفة شحن قبل إرسال أي قطعة.',
  },
  {
    questionEn: 'How do I track my order?',
    questionAr: 'كيف أتتبع طلبي؟',
    answerEn: 'We confirm every order with you by phone or WhatsApp before dispatch. For any update on your order, message us on WhatsApp with your name and phone number.',
    answerAr: 'بنأكد كل طلب معكِ بالتليفون أو واتساب قبل الإرسال. ولأي استفسار عن حالة طلبك، ابعتي لنا واتساب بالاسم ورقم الهاتف.',
  },
  {
    questionEn: 'Do you ship internationally?',
    questionAr: 'هل تشحنون دولياً؟',
    answerEn: 'Not at the moment. We currently deliver inside Egypt only, with cash on delivery.',
    answerAr: 'لا، حاليًا بنوصل داخل مصر فقط، والدفع عند الاستلام.',
  },
  {
    questionEn: 'How can I change or cancel my order?',
    questionAr: 'كيف يمكنني تعديل أو إلغاء طلبي؟',
    answerEn: 'Message us on WhatsApp as soon as possible, ideally before we confirm and dispatch your order, and we will update or cancel it for you.',
    answerAr: 'كلمينا واتساب في أقرب وقت، ويفضل قبل تأكيد الطلب وإرساله، وهنعدّله أو نلغيه لكِ.',
  },
  {
    questionEn: 'What payment methods do you accept?',
    questionAr: 'ما هي طرق الدفع المقبولة؟',
    answerEn: 'Cash on delivery only for now. You pay when your order arrives; we never ask for advance payment.',
    answerAr: 'الدفع عند الاستلام فقط حاليًا. بتدفعي لما الطلب يوصلك، ومبنطلبش أي دفع مقدم.',
  },
]

const subjects = [
  { valueEn: 'General Inquiry', valueAr: 'استفسار عام' },
  { valueEn: 'Order Support', valueAr: 'دعم الطلبات' },
  { valueEn: 'Product Question', valueAr: 'استفسار عن منتج' },
  { valueEn: 'Returns & Exchanges', valueAr: 'الإرجاع والاستبدال' },
  { valueEn: 'Partnership', valueAr: 'الشراكات' },
  { valueEn: 'Other', valueAr: 'أخرى' },
]

export function ContactPage() {
  const { language, isRTL, dir } = useLanguage()
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isSubmitted, setIsSubmitted] = React.useState(false)
  const [errorMsg, setErrorMsg] = React.useState('')
  
  const [formData, setFormData] = React.useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setErrorMsg('')

    try {
      const response = await csrfFetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (response.ok) {
        setIsSubmitted(true)
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' })
        // Reset success message after 5 seconds
        setTimeout(() => setIsSubmitted(false), 5000)
      } else {
        setErrorMsg(
          data.error ||
            (language === 'ar' ? 'تعذّر إرسال الرسالة' : 'Failed to send message')
        )
      }
    } catch {
      setErrorMsg(
        language === 'ar'
          ? 'تعذّر إرسال الرسالة. حاول مرة أخرى.'
          : 'Failed to send message. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background" dir={dir}>
      {/* Hero Section */}
      <section className="relative bg-gradient-hero py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-foreground mb-4">
              {language === 'ar' ? 'اتصل بنا' : 'Contact Us'}
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {language === 'ar'
                ? 'نحن هنا لمساعدتك. تواصل معنا وسنرد عليك في أقرب وقت ممكن.'
                : "We're here to help. Get in touch and we'll respond as soon as possible."}
            </p>
          </motion.div>
        </div>
      </section>

      {/* Contact Form & Info Section */}
      <section className="py-12 md:py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
            {/* Contact Form */}
            <motion.div
              initial={{ opacity: 0, x: isRTL ? 20 : -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-2"
            >
              <Card className="border-0 shadow-lg">
                <CardContent className="p-6 md:p-8">
                  <h2 className="text-2xl font-serif font-semibold mb-6">
                    {language === 'ar' ? 'أرسل لنا رسالة' : 'Send us a message'}
                  </h2>
                  
                  {isSubmitted ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-12"
                    >
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                        <Send className="h-8 w-8 text-primary" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2">
                        {language === 'ar' ? 'تم إرسال رسالتك!' : 'Message Sent!'}
                      </h3>
                      <p className="text-muted-foreground">
                        {language === 'ar'
                          ? 'شكراً لتواصلك معنا. سنرد عليك قريباً.'
                          : 'Thank you for contacting us. We\'ll get back to you soon.'}
                      </p>
                    </motion.div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">
                            {language === 'ar' ? 'الاسم' : 'Name'} *
                          </Label>
                          <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder={language === 'ar' ? 'أدخل اسمك' : 'Enter your name'}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="email">
                            {language === 'ar' ? 'البريد الإلكتروني' : 'Email'} *
                          </Label>
                          <Input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            placeholder={language === 'ar' ? 'أدخل بريدك الإلكتروني' : 'Enter your email'}
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="phone">
                            {language === 'ar' ? 'رقم الهاتف' : 'Phone'}
                          </Label>
                          <Input
                            id="phone"
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            placeholder={language === 'ar' ? 'أدخل رقم هاتفك' : 'Enter your phone number'}
                            dir="ltr"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="subject">
                            {language === 'ar' ? 'الموضوع' : 'Subject'} *
                          </Label>
                          <div className="relative">
                            <select
                              id="subject"
                              value={formData.subject}
                              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                              required
                              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 appearance-none"
                            >
                              <option value="">
                                {language === 'ar' ? 'اختر الموضوع' : 'Select subject'}
                              </option>
                              {subjects.map((subject, index) => (
                                <option key={index} value={language === 'ar' ? subject.valueAr : subject.valueEn}>
                                  {language === 'ar' ? subject.valueAr : subject.valueEn}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className="absolute end-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="message">
                          {language === 'ar' ? 'الرسالة' : 'Message'} *
                        </Label>
                        <Textarea
                          id="message"
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          placeholder={language === 'ar' ? 'اكتب رسالتك هنا...' : 'Write your message here...'}
                          rows={5}
                          required
                        />
                      </div>

                      {errorMsg && (
                        <p
                          role="alert"
                          className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-3"
                        >
                          {errorMsg}
                        </p>
                      )}

                      <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting}>
                        {isSubmitting ? (
                          <>
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                              className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full me-2"
                            />
                            {language === 'ar' ? 'جاري الإرسال...' : 'Sending...'}
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4 me-2" />
                            {language === 'ar' ? 'إرسال الرسالة' : 'Send Message'}
                          </>
                        )}
                      </Button>
                    </form>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            {/* Contact Info Sidebar */}
            <motion.div
              initial={{ opacity: 0, x: isRTL ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="space-y-6"
            >
              {/* Contact Details */}
              <Card className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">
                    {language === 'ar' ? 'معلومات التواصل' : 'Contact Information'}
                  </h3>
                  <div className="space-y-4">
                    {contactInfo.map((info, index) => (
                      <div key={index} className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <info.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className={cn(isRTL && "text-end")}>
                          <p className="text-sm text-muted-foreground">
                            {language === 'ar' ? info.labelAr : info.labelEn}
                          </p>
                          {'href' in info ? (
                            <a
                              href={info.href}
                              className="font-medium hover:text-primary transition-colors"
                              dir={info.icon === Phone ? 'ltr' : undefined}
                            >
                              {info.value}
                            </a>
                          ) : (
                            <p className="font-medium">
                              {language === 'ar' ? info.valueAr : info.valueEn}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Social Links */}
              <Card className="border-0 shadow-lg">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">
                    {language === 'ar' ? 'تابعنا' : 'Follow Us'}
                  </h3>
                  <div className="flex gap-3">
                    {socialLinks.map((social) => (
                      <motion.a
                        key={social.name}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        className="w-11 h-11 rounded-full bg-primary/10 flex items-center justify-center text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                      >
                        <social.icon className="h-5 w-5" />
                        <span className="sr-only">{social.name}</span>
                      </motion.a>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Map Section */}
      <section className="py-12 bg-secondary/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-2xl font-serif font-semibold text-center mb-6">
              {language === 'ar' ? 'موقعنا' : 'Our Location'}
            </h2>
            <div className="aspect-[16/6] md:aspect-[21/9] rounded-2xl overflow-hidden bg-secondary border border-border">
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/10">
                <div className="text-center">
                  <MapPin className="h-12 w-12 text-primary mx-auto mb-4" />
                  <p className="text-foreground font-medium">
                    {language === 'ar'
                      ? 'محل أبو أنس | ASTAR'
                      : 'Abu Anas | ASTAR shop'}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {language === 'ar'
                      ? 'الإسكندرية، المندرة قبلي، شارع محمد عطية'
                      : 'Mohamed Attia St., Mandara Qibli, Alexandria, Egypt'}
                  </p>
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=%D8%B4%D8%A7%D8%B1%D8%B9+%D9%85%D8%AD%D9%85%D8%AF+%D8%B9%D8%B7%D9%8A%D8%A9+%D8%A7%D9%84%D9%85%D9%86%D8%AF%D8%B1%D8%A9+%D9%82%D8%A8%D9%84%D9%8A+%D8%A7%D9%84%D8%A5%D8%B3%D9%83%D9%86%D8%AF%D8%B1%D9%8A%D8%A9"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-4 text-sm font-medium text-primary hover:underline"
                  >
                    {language === 'ar' ? 'افتحي الاتجاهات على خرائط جوجل' : 'Open directions in Google Maps'}
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-12 md:py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-8"
          >
            <h2 className="text-2xl md:text-3xl font-serif font-semibold mb-4">
              {language === 'ar' ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {language === 'ar'
                ? 'ابحث عن إجابات للأسئلة الشائعة أو تواصل معنا لمزيد من المساعدة'
                : 'Find answers to common questions or contact us for more help'}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="max-w-3xl mx-auto"
          >
            <Accordion type="single" collapsible className="w-full space-y-3">
              {faqItems.map((item, index) => (
                <AccordionItem
                  key={index}
                  value={`item-${index}`}
                  className="bg-card border rounded-lg px-6 data-[state=open]:shadow-md"
                >
                  <AccordionTrigger className="text-start hover:no-underline py-4">
                    <span className="font-medium">
                      {language === 'ar' ? item.questionAr : item.questionEn}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-4">
                    {language === 'ar' ? item.answerAr : item.answerEn}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
