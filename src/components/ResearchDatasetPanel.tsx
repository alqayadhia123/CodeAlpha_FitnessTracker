import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { fitnessDatasetSummary as data } from "../data/fitnessDatasetSummary";

type Props = { language: "ar" | "en" };

export default function ResearchDatasetPanel({ language }: Props) {
  const ar = language === "ar";
  const t = ar ? {
    title: "مختبر بيانات اللياقة البحثية",
    subtitle: "ملف منفصل للاستكشاف — لا يدخل في سجل المستخدم الشخصي",
    warning: "عينة غير موثقة، مع مؤشرات بنيوية ترجّح أنها بيانات مولّدة. المصدر والترخيص وطريقة القياس غير مرفقة.",
    rows: "السجلات", users: "معرّفات المستخدمين", dates: "الأيام المغطاة",
    missing: "نوع التمرين المفقود", chart: "متوسط الخطوات المبلّغ عنها شهرياً",
    note: "إحصاء وصفي للعينة فقط؛ لا يمثل اتجاهاً سكانياً أو قياساً شخصياً ولا يصلح للتنبؤ.",
    duplicate: "صفوف ضمن مفاتيح مستخدم/تاريخ مكررة",
    extra: "سجلات زائدة بعد أول ظهور للمفتاح",
    policy: "لم تُحذف السجلات الملتبسة ولم تُعوّض القيم المفقودة. تبقى البيانات خارج السجل الشخصي والمزامنة السحابية.",
    range: "الفترة"
  } : {
    title: "Research Fitness Dataset Lab",
    subtitle: "An isolated exploration dataset — excluded from personal activity records",
    warning: "Unverified sample with structural indicators suggesting generated data. Source, license and measurement protocol were not supplied.",
    rows: "Rows", users: "User-like IDs", dates: "Dates covered",
    missing: "Missing workout type", chart: "Monthly mean reported steps",
    note: "Descriptive statistics for this sample only; not a population trend, personal measurement or prediction target.",
    duplicate: "Rows in repeated user/date keys",
    extra: "Extra rows after first key occurrence",
    policy: "Ambiguous rows were retained and missing values were not imputed. This dataset stays outside personal records and cloud sync.",
    range: "Date range"
  };
  return <section className="panel analytics-panel" aria-labelledby="research-dataset-title">
    <div className="section-heading"><div><h2 id="research-dataset-title">{t.title}</h2><p>{t.subtitle}</p></div><span className="source-pill demo">{ar ? "عينة بحثية" : "Research sample"}</span></div>
    <div role="note" style={{padding:14,borderRadius:12,background:"rgba(224,164,76,.10)",border:"1px solid rgba(224,164,76,.32)",marginBottom:18,lineHeight:1.7}}>
      <strong>{ar ? "تنبيه جودة البيانات" : "Data quality notice"}:</strong> {t.warning}
    </div>
    <div className="analytics-kpis">
      <div><span>{t.rows}</span><b>{data.rows.toLocaleString(language)}</b></div>
      <div><span>{t.users}</span><b>{data.uniqueUsers.toLocaleString(language)}</b></div>
      <div><span>{t.dates}</span><b>{data.uniqueDates.toLocaleString(language)}</b></div>
      <div><span>{t.missing}</span><b>{data.missingWorkoutType.toLocaleString(language)}</b></div>
    </div>
    <div style={{display:"flex",flexWrap:"wrap",gap:18,margin:"12px 0 20px",color:"#8291a6",fontSize:13}}>
      <span>{t.range}: {data.dateMin} — {data.dateMax}</span>
      <span>{t.duplicate}: {data.duplicateUserDateRows.toLocaleString(language)}</span>
      <span>{t.extra}: {data.duplicateUserDateExtraRows.toLocaleString(language)}</span>
    </div>
    <div className="section-heading"><div><h3>{t.chart}</h3><p>{t.note}</p></div></div>
    <div style={{width:"100%",height:230}}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data.monthly.map((item) => ({ ...item }))} margin={{top:8,right:8,left:0,bottom:0}}>
          <defs><linearGradient id="researchStepsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#9b8df0" stopOpacity={0.28}/><stop offset="95%" stopColor="#9b8df0" stopOpacity={0}/></linearGradient></defs>
          <CartesianGrid strokeDasharray="3 5" stroke="#26364b" vertical={false}/>
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill:"#8291a6",fontSize:10}} minTickGap={24}/>
          <YAxis axisLine={false} tickLine={false} tick={{fill:"#8291a6",fontSize:11}} width={48}/>
          <Tooltip contentStyle={{background:"#172538",border:"1px solid #2b3d54",borderRadius:12,color:"#f4f7fb"}} formatter={(value) => [Number(value).toLocaleString(language),ar ? "متوسط الخطوات" : "Mean steps"]}/>
          <Area type="monotone" dataKey="avg_steps" stroke="#9b8df0" strokeWidth={2} fill="url(#researchStepsFill)"/>
        </AreaChart>
      </ResponsiveContainer>
    </div>
    <p className="muted" style={{marginTop:12}}>{t.policy}</p>
  </section>;
}
