'use client'

import { useLanguage } from '@/lib/i18n'

export type PolicyKind = 'shipping' | 'returns' | 'privacy' | 'terms'

interface PolicyContent {
  titleAr: string
  titleEn: string
  sections: { headingAr: string; headingEn: string; bodyAr: string[]; bodyEn: string[] }[]
}

const POLICIES: Record<PolicyKind, PolicyContent> = {
  shipping: {
    titleAr: 'سياسة الشحن والتوصيل',
    titleEn: 'Shipping & Delivery Policy',
    sections: [
      {
        headingAr: 'الدفع',
        headingEn: 'Payment',
        bodyAr: ['الدفع عند الاستلام فقط حاليًا. لا نطلب الدفع مقدمًا بالبطاقة أو التحويل.'],
        bodyEn: ['Cash on delivery only for now. We do not ask for advance card or transfer payment.'],
      },
      {
        headingAr: 'التوصيل داخل الإسكندرية',
        headingEn: 'Delivery inside Alexandria',
        bodyAr: ['رسوم التوصيل داخل الإسكندرية 50 جنيه، وتُضاف إلى قيمة الطلب وتُدفع عند الاستلام.'],
        bodyEn: ['Delivery inside Alexandria costs EGP 50, added to your order and paid on delivery.'],
      },
      {
        headingAr: 'الشحن لباقي المحافظات',
        headingEn: 'Shipping to other governorates',
        bodyAr: [
          'لا يوجد سعر شحن ثابت لباقي المحافظات. يتم تحديد تكلفة الشحن حسب المحافظة والعنوان، ونؤكدها معكِ قبل إرسال الطلب، ولن يتم الشحن قبل موافقتك على الإجمالي.',
          'عشان كده قد يظهر إجمالي الطلب في صفحة الدفع قبل إضافة الشحن، وهنوضح لكِ الإجمالي النهائي عند تأكيد الطلب.',
        ],
        bodyEn: [
          'There is no fixed shipping price for other governorates. The cost depends on the governorate and address; we confirm it with you before dispatch, and nothing ships before you approve the final total.',
          'That is why checkout may show your total before shipping; we confirm the final total when we confirm your order.',
        ],
      },
      {
        headingAr: 'تأكيد الطلب',
        headingEn: 'Order confirmation',
        bodyAr: ['بعد إرسال الطلب بنتواصل معكِ للتأكيد على المنتج والمقاس واللون والعنوان وتكلفة الشحن قبل التنفيذ.'],
        bodyEn: ['After you place an order we contact you to confirm the item, size, colour, address and shipping cost before dispatch.'],
      },
    ],
  },
  returns: {
    titleAr: 'سياسة الاستبدال والاسترجاع',
    titleEn: 'Exchange & Returns Policy',
    sections: [
      {
        headingAr: 'مدة الإرجاع والاستبدال',
        headingEn: 'Return & exchange window',
        bodyAr: [
          'يمكنكِ طلب إرجاع أو استبدال المنتج خلال 14 يومًا من تاريخ الشراء.',
          'تواصلي معنا على واتساب لطلب الإرجاع أو الاستبدال، وهنوضح لكِ الخطوات وإمكانية الاستبدال حسب توفر المقاس أو اللون البديل.',
        ],
        bodyEn: [
          'You may request a return or exchange within 14 days from the purchase date.',
          'Message us on WhatsApp to request a return or exchange, and we will explain the steps and exchange options based on alternative size or colour availability.',
        ],
      },
      {
        headingAr: 'حالة المنتج',
        headingEn: 'Item condition',
        bodyAr: [
          'يجب أن يكون المنتج في حالته الأصلية، غير مستخدم، ومعه التيكت والتغليف الأصلي إن وجد.',
          'يتم فحص المنتج عند وصوله إلينا، ويتم ترتيب الاستبدال أو رد القيمة بعد التأكد من حالته.',
        ],
        bodyEn: [
          'The item must be in its original, unused condition, with its tags and original packaging where applicable.',
          'The item is inspected when it reaches us, and the exchange or refund is arranged after its condition is confirmed.',
        ],
      },
      {
        headingAr: 'عيب أو خطأ في الطلب',
        headingEn: 'Defect or wrong item',
        bodyAr: ['لو وصلكِ منتج مختلف عن طلبك أو فيه عيب واضح، صوّريه وتواصلي معنا فورًا وهنراجع الحالة ونحلها معكِ.'],
        bodyEn: ['If you receive a different item from what you ordered, or an item with a clear defect, photograph it and contact us right away so we can review and resolve it.'],
      },
      {
        headingAr: 'ملحوظة',
        headingEn: 'Please note',
        bodyAr: ['تفاصيل الشحن ومن يتحمل تكلفته في كل حالة يتم تأكيدها معكِ عند التواصل، قبل إرسال أي قطعة.'],
        bodyEn: ['Shipping details and who covers the cost in each case are confirmed with you when you contact us, before anything is sent back.'],
      },
    ],
  },
  privacy: {
    titleAr: 'سياسة الخصوصية',
    titleEn: 'Privacy Policy',
    sections: [
      {
        headingAr: 'البيانات اللي بنجمعها',
        headingEn: 'What we collect',
        bodyAr: ['بنجمع البيانات اللازمة لتنفيذ طلبك فقط، زي الاسم ورقم الهاتف والعنوان والمحافظة، وأي ملاحظات تكتبيها مع الطلب.'],
        bodyEn: ['We collect only what is needed to fulfil your order, such as your name, phone number, address, governorate, and any notes you add.'],
      },
      {
        headingAr: 'استخدام البيانات',
        headingEn: 'How we use it',
        bodyAr: [
          'بنستخدم بياناتك لتأكيد الطلب وتوصيله والتواصل معكِ بخصوصه.',
          'لا نبيع بياناتك ولا نشاركها لأغراض تسويقية مع طرف ثالث. قد نشارك بيانات التوصيل اللازمة فقط مع جهة الشحن لتنفيذ الطلب.',
        ],
        bodyEn: [
          'We use your details to confirm and deliver your order and to contact you about it.',
          'We do not sell your data or share it for third-party marketing. Delivery details are shared only with the courier where needed to complete your order.',
        ],
      },
      {
        headingAr: 'التواصل بخصوص بياناتك',
        headingEn: 'Questions about your data',
        bodyAr: ['لو عندك أي سؤال عن بياناتك أو عايزة تعديلها، تواصلي معنا على واتساب أو البريد الإلكتروني الموجود في صفحة التواصل.'],
        bodyEn: ['For any question about your data, or to correct it, contact us on WhatsApp or by the email shown on the contact page.'],
      },
    ],
  },
  terms: {
    titleAr: 'الشروط والأحكام',
    titleEn: 'Terms of Service',
    sections: [
      {
        headingAr: 'الطلبات والأسعار',
        headingEn: 'Orders and prices',
        bodyAr: [
          'الأسعار المعروضة بالجنيه المصري. قد تختلف تكلفة الشحن حسب المحافظة كما هو موضح في سياسة الشحن.',
          'يُعتبر الطلب مؤكدًا بعد تواصلنا معكِ وتأكيد المنتج والمقاس واللون والعنوان والإجمالي.',
        ],
        bodyEn: [
          'Prices are shown in Egyptian pounds. Shipping may vary by governorate as explained in the shipping policy.',
          'An order is confirmed once we contact you and confirm the item, size, colour, address and total.',
        ],
      },
      {
        headingAr: 'الدفع عند الاستلام',
        headingEn: 'Cash on delivery',
        bodyAr: ['الدفع نقدًا عند استلام الطلب. يرجى التأكد من توفر المبلغ أو وسيلة دفع مناسبة عند وصول المندوب.'],
        bodyEn: ['Payment is in cash when your order arrives. Please have the amount ready when the courier arrives.'],
      },
      {
        headingAr: 'توفر المنتجات',
        headingEn: 'Availability',
        bodyAr: ['المخزون المعروض قد يتغير. لو قطعة أو مقاس غير متوفر وقت التأكيد، هنبلغك قبل التنفيذ ونقترح بديلًا أو نلغي الطلب بدون أي تكلفة.'],
        bodyEn: ['Displayed stock can change. If an item or size is unavailable at confirmation, we will tell you before dispatch and offer an alternative or cancel at no cost.'],
      },
    ],
  },
}

export function PolicyPage({ kind }: { kind: PolicyKind }) {
  const { language, dir } = useLanguage()
  const policy = POLICIES[kind]
  const isAr = language === 'ar'

  return (
    <div className="min-h-screen bg-background" dir={dir}>
      <section className="bg-gradient-hero py-14 md:py-20">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-foreground">
            {isAr ? policy.titleAr : policy.titleEn}
          </h1>
          <p className="text-muted-foreground mt-3">ASTAR | أبو أنس</p>
        </div>
      </section>
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-4 max-w-3xl space-y-10">
          {policy.sections.map((section) => (
            <div key={section.headingEn}>
              <h2 className="text-xl font-semibold text-foreground mb-3">
                {isAr ? section.headingAr : section.headingEn}
              </h2>
              {(isAr ? section.bodyAr : section.bodyEn).map((paragraph, index) => (
                <p key={index} className="text-muted-foreground leading-relaxed mb-3">
                  {paragraph}
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
