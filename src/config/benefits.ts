/** Optional services. An empty list is valid. */
export interface Benefit {
  id: string;
  iconName: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  highlight?: boolean;
}

export const benefits: Benefit[] = [
  {id:'material',iconName:'PencilRuler',titleAr:'أدوات الورشة',titleEn:'Workshop materials',descAr:'استلم أدواتك عند دخول الاستوديو.',descEn:'Pick up your materials at the studio entrance.'},
  {id:'access',iconName:'Accessibility',titleAr:'تسهيلات الوصول',titleEn:'Accessibility',descAr:'تواصل مع المنظم لترتيب ما تحتاج إليه.',descEn:'Contact the host to arrange assistance.'},
  {id:'help',iconName:'Info',titleAr:'مكتب الاستقبال',titleEn:'Information desk',descAr:'اسأل عن مواعيد الجلسات وأماكنها.',descEn:'Ask about session times and locations.'},
];
