import type { Customer, Employee } from "@/lib/types";

export const customers: Customer[] = [
  { id: "C-1001", company: "Al-Madina Traders", contact: "Haji Abdul Rehman", phone: "+92 300 2145678", city: "Karachi", address: "Shop 14, Jodia Bazar, Karachi", email: "almadina.traders@example.pk", ntn: "4127783-6", since: "2019-03-11", creditLimit: 6_000_000, segment: "Key Account", payment: "average" },
  { id: "C-1002", company: "Shaheen Electronics", contact: "Kamran Shaheen", phone: "+92 321 8820413", city: "Karachi", address: "Office 3, Abdullah Haroon Rd, Saddar, Karachi", email: "kamran@shaheen-electronics.example.pk", ntn: "3829145-2", since: "2020-07-02", creditLimit: 8_000_000, segment: "Key Account", payment: "average" },
  { id: "C-1003", company: "Noor Textiles (Pvt) Ltd", contact: "Muhammad Asif Noor", phone: "+92 300 6612907", city: "Faisalabad", address: "Plot 22, Sargodha Road Industrial Estate, Faisalabad", email: "imports@noortextiles.example.pk", ntn: "2210984-7", since: "2018-11-19", creditLimit: 10_000_000, segment: "Key Account", payment: "good" },
  { id: "C-1004", company: "Bilal Auto Parts", contact: "Bilal Ahmed", phone: "+92 333 4471205", city: "Lahore", address: "26 Badami Bagh, Lahore", email: "bilal.autoparts@example.pk", ntn: "5501327-1", since: "2021-05-08", creditLimit: 3_000_000, segment: "Regular", payment: "slow" },
  { id: "C-1005", company: "Karachi Home Appliances", contact: "Usman Ghani", phone: "+92 302 9934410", city: "Karachi", address: "B-17, SITE Area, Karachi", email: "usman@kha.example.pk", ntn: "4471209-3", since: "2020-01-15", creditLimit: 7_000_000, segment: "Key Account", payment: "average" },
  { id: "C-1006", company: "Rehman Garments", contact: "Asif Rehman", phone: "+92 345 2208761", city: "Karachi", address: "F-41, Korangi Industrial Area, Karachi", email: "asif@rehmangarments.example.pk", ntn: "3390821-5", since: "2022-02-21", creditLimit: 2_500_000, segment: "Regular", payment: "good" },
  { id: "C-1007", company: "Zainab Cosmetics", contact: "Zainab Hussain", phone: "+92 323 4410982", city: "Lahore", address: "Shop 7, Shah Alam Market, Lahore", email: "zainab.cosmetics@example.pk", ntn: "6120457-8", since: "2023-04-03", creditLimit: 1_500_000, segment: "New", payment: "good" },
  { id: "C-1008", company: "Pak Solar Solutions", contact: "Farhan Siddiqui", phone: "+92 300 8234516", city: "Karachi", address: "Suite 504, Business Avenue, Shahrah-e-Faisal, Karachi", email: "farhan@paksolar.example.pk", ntn: "4892210-4", since: "2021-09-27", creditLimit: 9_000_000, segment: "Key Account", payment: "slow" },
  { id: "C-1009", company: "Hamza Furniture House", contact: "Hamza Malik", phone: "+92 331 5528790", city: "Islamabad", address: "Plot 9, I-9/2 Industrial Area, Islamabad", email: "hamza@hfh.example.pk", ntn: "5023318-9", since: "2022-06-14", creditLimit: 4_000_000, segment: "Regular", payment: "average" },
  { id: "C-1010", company: "Quetta Hardware Co.", contact: "Naseebullah Kakar", phone: "+92 334 8802145", city: "Quetta", address: "Liaquat Bazar, Quetta", email: "qhc@example.pk", ntn: "7110293-2", since: "2023-01-09", creditLimit: 2_000_000, segment: "Regular", payment: "slow" },
  { id: "C-1011", company: "Sialkot Sports Industries", contact: "Tariq Butt", phone: "+92 300 6159023", city: "Sialkot", address: "Small Industrial Estate, Sialkot", email: "tariq@sialkotsports.example.pk", ntn: "2981744-0", since: "2019-08-30", creditLimit: 5_000_000, segment: "Regular", payment: "good" },
  { id: "C-1012", company: "Memon Toys & Gifts", contact: "Yousuf Memon", phone: "+92 321 2079834", city: "Karachi", address: "Shop 112, Boulton Market, Karachi", email: "yousuf@memontoys.example.pk", ntn: "3718802-6", since: "2020-10-12", creditLimit: 3_500_000, segment: "Regular", payment: "average" },
];

export const employees: Employee[] = [
  { id: "E-01", name: "Imran Qureshi", role: "Clearing Agent · KICT", initials: "IQ" },
  { id: "E-02", name: "Sana Iqbal", role: "Accounts Officer", initials: "SI" },
  { id: "E-03", name: "Faisal Memon", role: "Documentation", initials: "FM" },
  { id: "E-04", name: "Ayesha Khan", role: "Customer Support", initials: "AK" },
  { id: "E-05", name: "Waqar Ahmed", role: "Operations · Port Qasim", initials: "WA" },
  { id: "E-06", name: "Li Wei", role: "China Warehouse · Yiwu", initials: "LW" },
];

export const customerById = (id: string) => customers.find((c) => c.id === id)!;
