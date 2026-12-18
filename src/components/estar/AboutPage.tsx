'use client'

import { motion } from 'framer-motion'
import { Heart, MapPin, PackageCheck, Wallet } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { useLanguage } from '@/lib/i18n'

const facts = [
  {
    icon: MapPin,
    titleAr: 'محل حقيقي في الإسكندرية',
    titleEn: 'A real shop in Alexandria',
    descAr: 'محلنا في المندرة قبلي، شارع محمد عطية، والقطع المعروضة من مخزون المحل.',
    descEn: 'Our shop is in Mandara Qibli, Mohamed Attia St., and the pieces shown come from our shop stock.',
  },
  {
    icon: Wallet,
    titleAr: 'الدفع عند الاستلام',
    titleEn: 'Cash on delivery',
    descAr: 'بتدفعي لما الطلب يوصلك. مبنطلبش دفع مقدم بالبطاقة أو التحويل.',
    descEn: 'You pay when your order arrives. We never ask for advance card or transfer payment.',
  },
  {
    icon: PackageCheck,
    titleAr: 'شحن واضح قبل التنفيذ',
    titleEn: 'Clear shipping before dispatch',
    descAr: 'التوصيل داخل الإسكندرية 50 جنيه، وشحن باقي المحافظات بنؤكده معكِ قبل إرسال الطلب.',
    descEn: 'Alexandria delivery is EGP 50; shipping to other governorates is confirmed with you before dispatch.',
  },
  {
    icon: Heart,
    titleAr: 'ملابس محتشمة بعناية',
    titleEn: 'Modest clothing, chosen with care',
    descAr: 'عبايات وملابس محتشمة بنختارها لعميلاتنا في مصر، مع اهتمام بالمقاس والخامة والراحة.',
    descEn: 'Abayas and modest clothing chosen for our customers in Egypt, with care for fit, fabric and comfort.',
  },
]

export function AboutPage() {
  const { language, dir } = useLanguage()
  const isAr = language === 'ar'

  return (
    <div className="min-h-screen bg-background" dir={dir}>
      <section className="relative bg-gradient-hero py-20 md:py-28">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-foreground mb-6">
              {isAr ? 'قصتنا' : 'Our Story'}
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              {isAr
                ? 'استار أبو أنس (استار حجاب): محل أبو أنس لملابس المحجبات في الإسكندرية، عبايات وإدناء ونقاب وفساتين محتشمة بنوصلها لعميلاتنا داخل مصر بالدفع عند الاستلام.'
                : 'ASTAR | Abu Anas: a modest clothing shop in Alexandria, delivering across Egypt with cash on delivery.'}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-16 md:py-20">
        <div className="container mx-auto px-4 max-w-3xl space-y-5 text-muted-foreground leading-relaxed">
          <h2 className="text-3xl font-serif font-bold text-foreground">
            {isAr ? 'إحنا مين؟' : 'Who we are'}
          </h2>
          <p>
            {isAr
              ? 'إحنا محل أبو أنس لملابس المحجبات في المندرة قبلي بالإسكندرية، واستار أبو أنس (استار حجاب) هو اسم متجرنا الإلكتروني. نفس المحل ونفس المخزون، بس بنقرب لكِ القطع أونلاين عشان تختاري براحتك وتطلبي من البيت.'
              : 'We are the Abu Anas shop in Mandara Qibli, Alexandria, and ASTAR is our online store name. Same shop, same stock, brought online so you can choose comfortably and order from home.'}
          </p>
          <p>
            {isAr
              ? 'بنركز حاليًا على عميلاتنا في مصر: الدفع عند الاستلام، التوصيل داخل الإسكندرية بـ 50 جنيه، وشحن باقي المحافظات بنحدد تكلفته ونؤكدها معكِ قبل تنفيذ الطلب.'
              : 'We currently focus on customers in Egypt: cash on delivery, EGP 50 delivery inside Alexandria, and shipping to other governorates quoted and confirmed with you before dispatch.'}
          </p>
          <p>
            {isAr
              ? 'لو محتاجة مساعدة في المقاس أو اللون أو تفاصيل أي قطعة، كلمينا واتساب أو زورينا في المحل، وهنساعدك تختاري الأنسب.'
              : 'If you need help with sizing, colours or any item details, message us on WhatsApp or visit the shop and we will help you choose.'}
          </p>
        </div>
      </section>

      <section className="py-16 md:py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {facts.map((fact, index) => (
              <motion.div
                key={fact.titleEn}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
              >
                <Card className="h-full text-center border-0 shadow-md bg-card">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <fact.icon className="h-6 w-6 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">
                      {isAr ? fact.titleAr : fact.titleEn}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {isAr ? fact.descAr : fact.descEn}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
