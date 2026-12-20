/*
  კითხვარის პარამეტრები — აქ შეგიძლია შეცვალო კითხვები და პასუხების მისამართი.

  endpoint — Google Apps Script-ის Web App მისამართი (იხ. README.md).
             სანამ ცარიელია, ფორმა მუშაობს „დემო რეჟიმში“: არაფერს აგზავნის.

  კითხვის ტიპები:
    likert — 1–5 შკალა („სრულიად არ ვეთანხმები“ … „სრულიად ვეთანხმები“)
    choice — ერთი პასუხი ჩამონათვალიდან (options)
    stars  — 1–5 ვარსკვლავი
    nps    — 0–10 შკალა (რეკომენდაცია)
    text   — ღია კითხვა (მრავალხაზიანი ტექსტი)

  column — სვეტის სათაური Google ცხრილში.
*/
window.FEEDBACK_CONFIG = {
  endpoint: "https://script.google.com/macros/s/AKfycbzJRBqxCDyw5qdNOamwI-2WMf7y9eHOIp34BBhjUAzovxkiGW0z-e8m6UlTI8QEVIKEig/exec",

  storageKey: "lecturer-feedback-v1",

  questions: [
    {
      id: "clarity",
      type: "likert",
      required: true,
      column: "ნათელი ახსნა (1–5)",
      text: "ლექტორი თემებს ნათლად და გასაგებად ხსნიდა.",
    },
    {
      id: "expertise",
      type: "likert",
      required: true,
      column: "საგნის ცოდნა (1–5)",
      text: "ლექტორი საგანს ღრმად ფლობდა და კითხვებზე ზუსტად პასუხობდა.",
    },
    {
      id: "support",
      type: "likert",
      required: true,
      column: "დახმარება პრაქტიკაზე (1–5)",
      text: "პრაქტიკულ სავარჯიშოებზე, როცა ვიჭედებოდი, დახმარებას დროულად ვიღებდი.",
    },
    {
      id: "atmosphere",
      type: "likert",
      required: true,
      column: "თავისუფალი გარემო (1–5)",
      text: "კითხვის დასმა და საკუთარი აზრის გამოთქმა თავისუფლად შემეძლო.",
    },
    {
      id: "pace",
      type: "choice",
      required: true,
      column: "ტემპი",
      text: "როგორი იყო კურსის ტემპი?",
      options: ["ძალიან ნელი", "ნელი", "შესაფერისი", "სწრაფი", "ძალიან სწრაფი"],
    },
    {
      id: "overall",
      type: "stars",
      required: true,
      column: "საერთო შეფასება (1–5)",
      text: "საერთო ჯამში, როგორ შეაფასებდი ლექტორს?",
      labels: ["სუსტი", "საშუალოზე დაბალი", "საშუალო", "კარგი", "შესანიშნავი"],
    },
    {
      id: "recommend",
      type: "nps",
      required: true,
      column: "რეკომენდაცია (0–10)",
      text: "რამდენად სავარაუდოა, რომ ამ კურსს მეგობარს ან კოლეგას ურჩევ?",
      ends: ["ნაკლებად სავარაუდოა", "აუცილებლად ვურჩევ"],
    },
    {
      id: "liked",
      type: "text",
      required: false,
      column: "რა მოეწონა",
      text: "რა მოგეწონა ყველაზე მეტად ლექტორის სწავლებაში?",
      placeholder: "მაგ.: ახსნის მანერა, მაგალითები, დახმარება სავარჯიშოებზე…",
    },
    {
      id: "improve",
      type: "text",
      required: false,
      column: "რა გასაუმჯობესებელია",
      text: "რა უნდა გააუმჯობესოს ლექტორმა?",
      placeholder: "რა გაგიადვილებდა სწავლას?",
    },
  ],
};
