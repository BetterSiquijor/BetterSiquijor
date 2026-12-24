# Salaries and allowances in Siquijor

[Compare monthly salary schedules](/data?dataset=salaries) for Siquijor Province and its six municipalities. [Search individual COA records](/data?dataset=salaries&view=reported) for the state college and water district.

## Provincial and municipal salaries

The **2026 DBM salary schedules** give reference amounts for basic pay before allowances. Choose a local government and a salary step to see the figures for each office. With all steps selected, each range runs from step 1 to step 8.

- [Provincial government](/data?dataset=salaries&lgu=province) covers the governor, vice governor and provincial board members.
- [Enrique Villanueva](/data?dataset=salaries&lgu=enrique-villanueva), [Larena](/data?dataset=salaries&lgu=larena), [Lazi](/data?dataset=salaries&lgu=lazi), [Maria](/data?dataset=salaries&lgu=maria), [San Juan](/data?dataset=salaries&lgu=san-juan) and [Siquijor municipality](/data?dataset=salaries&lgu=siquijor) cover mayors, vice mayors and councilors.

DBM allows local councils to choose the full schedule, the income-class schedule or lower rates under the circular’s conditions. The comparison uses the income-class schedule. Confirm the local appropriation ordinance, date of adoption and applicable step before using these figures. The [elected officials directory](/data?dataset=officials) lists officeholders separately.

The **2002–2007 personnel spending** section shows the annual Personal Services expense for each entire local government. COA reports amounts in thousands of pesos. We converted them to pesos. The 2005 figure for Enrique Villanueva appears on PDF page 319. Larena has no separate entry for 2007.

## Individual records

[Search reported pay](/data?dataset=salaries&view=reported) by name, position, agency or year. Open a record to see the pay breakdown and the page numbers in the Commission on Audit (COA) report.

The reports cover **2009–2025** for two agencies in Siquijor.

- [Siquijor State College](/data?dataset=salaries&agency=Siquijor%20State%20College) has 258 records.
- [Metro Siquijor Water District](/data?dataset=salaries&agency=Metro%20Siquijor%20Water%20District) has 113 records.

### What the amounts mean

COA’s _Report on Salaries and Allowances_ (ROSA) covers officials and governing board members. It excludes rank-and-file payrolls. These two agencies’ records do not cover provincial or municipal government salaries.

Eight entries in the national rankings list the Province of Siquijor as the official’s home institution. The corresponding itemized amounts all come from college board roles. The same applies to the House affiliations of Jake Vincent Villa and Zaldy Samson Villa in 2021–2025. These entries tell us what the college reported for board service. The dataset does not establish salaries for the provincial, municipal or congressional offices.

Each row shows the **gross amount in Philippine pesos before tax** that one agency reported for a person in a calendar year. The amount can include allowances, bonuses and adjustments. People can serve for part of a year or hold several positions. The same person can appear in several reports.

The chart adds the matching agency amounts from Part II. Part VI breaks those amounts down by position. For example, [the college’s 2022 report](/data?dataset=salaries&year=2022&agency=Siquijor%20State%20College) includes a record with two positions. Adding the position totals again would count the same pay twice.

- **₱0.00** means the source recorded zero for that entry. A dash means the itemized value was blank.
- Names, titles and service periods follow each report. Seven college names differ between the two parts in 2013. Some 2012 entries list 15 months. Avoid estimating monthly pay from these figures.
- A listing alone says nothing about current employment or misconduct.

## Downloads

- [Provincial and municipal salary schedules and personnel spending in JSON](/data/local-government-pay.json)
- [Agency records in CSV](/data/salaries.csv)
- [Agency records with position details in JSON](/data/salaries.json)
- [Source register and file checksums](/data/salary-sources.json)

## Sources and reference dates

- [DBM Local Budget Circular 172, 16 July 2026](https://www.dbm.gov.ph/wp-content/uploads/Issuances/2026/Local-Budget-Circular/LOCAL-BUDGET-CIRCULAR-NO-172-DATED-JULY-16-2026.pdf), sections 5 and 13 and annexes A-3 and A-5 through A-7. The third tranche requires at least a year of second-tranche implementation.
- [DBM position classification manual](https://www.dbm.gov.ph/wp-content/uploads/2012/03/Manual-on-PCC-Chapter-9.pdf#page=6), pages 9-6 and 9-7, and [Department of Finance Order 074.2024](https://bir-cdn.bir.gov.ph/BIR/pdf/DOF%20NO.%2074-2024.pdf), PDF pages 5 and 26, for the grades and income classes.
- [BetterGov.ph dataset 45](https://data.bettergov.ph/datasets/45), checked against the [COA financial reports](https://huggingface.co/datasets/bettergovph/coa-audits/tree/main/pdfs/lgu), Volume III-B, provincial and municipal statements of income and expenses for 2002–2007. The source register lists the PDFs by year.

[BetterGov.ph dataset 44](https://data.bettergov.ph/datasets/44) is an independent extraction of COA’s ROSA reports, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). This page uses the 1 December 2026 edition, reviewed on 25 December 2026. The official COA reports and any corrections take precedence.

The [dataset notes](https://huggingface.co/datasets/bettergovph/coa-salaries) explain the national coverage. The 2002 report lacks the Part II agency table and the dataset has no editions for 2003–2008. BetterSiquijor uses the agency and position tables only. It excludes consolidated national rankings and indirect benefits.
