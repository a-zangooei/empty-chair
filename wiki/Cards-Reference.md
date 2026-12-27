# مرجع کامل کارت‌ها / Complete Cards Reference (108 Cards)

> این صفحه به‌صورت خودکار با دستور `npm run docs:wiki` از فایل مرجع `src/game/cards.ts` تولید می‌شود.
> *This page is auto-generated from `src/game/cards.ts` via `npm run docs:wiki`.*

## آمار و تطبیق موجودی کارت‌ها (بند 2.0) / Deck Inventory Reconciliation

| دسته / Category | نوع کد / Type | تعداد فیزیکی / Count | صفحه مرجع / Wiki Page |
| --- | --- | :---: | --- |
| رئیس‌جمهور / El Presidente | `Presidente` | 1 | [[Cards-Groups]] |
| گروه‌ها / Groups | `Group` | 30 | [[Cards-Groups]] |
| یادآور ترتیب بازی / Sequence Reminder | `Reminder` | 5 | [[Cards-Groups]] |
| شخصیت‌ها / Personalities | `Personality` | 15 | [[Cards-Characters]] |
| عامل‌ها / Agents | `Agent` | 15 | [[Cards-Characters]] |
| بحران‌ها / Crises | `Crisis` | 24 | [[Cards-Events-and-Scoring]] |
| تغییر موازنه / Power Shifts (Optional بند 9.3) | `PowerShift` | 6 | [[Cards-Events-and-Scoring]] |
| مراحل امتیازشماری / Scoring Rounds | `ScoringRound` | 4 | [[Cards-Events-and-Scoring]] |
| دستورکارهای پنهان / Hidden Agendas | `HiddenAgenda` | 8 | [[Cards-Events-and-Scoring]] |
| **مجموع کل / Total** | — | **108** | — |

## راهنمای ویژگی‌ها (Keywords)

| انگلیسی / English | فارسی / Persian | توضیح / Description |
| --- | --- | --- |
| `Armed` | نظامی | Armed |
| `Business` | تجاری | Business |
| `Criminal` | تبهکار | Criminal |
| `Government` | دولتی | Government |
| `Media` | رسانه | Media |
| `Social` | اجتماعی | Social |

## فهرست سریع همهٔ کارت‌ها / Quick Table of All Cards

| # | ID | نام فارسی | English Name | Type | Qty | Key | Keywords |
| :---: | --- | --- | --- | --- | :---: | :---: | --- |
| 1 | `el-presidente` | رئیس‌جمهور | El Presidente | `Presidente` | 1 | — | — |
| 2 | `grp-ministry-defense` | وزارت دفاع | Ministry of Defense | `Group` | 1 | — | Armed, Government |
| 3 | `grp-ministry-interior` | وزارت کشور و دادگستری | Ministry of Interior and Justice | `Group` | 1 | — | Armed, Government |
| 4 | `grp-3rd-infantry` | لشکر ۳ پیاده | 3rd Infantry Division | `Group` | 1 | — | Armed, Government |
| 5 | `grp-22nd-airborne` | تیپ ۲۲ هوابرد | 22nd Airborne Brigade | `Group` | 1 | — | Armed, Government |
| 6 | `grp-national-guard` | گارد ملی | National Guard | `Group` | 1 | — | Armed, Government |
| 7 | `grp-national-militia` | شبه‌نظامیان ملی | National Militia | `Group` | 1 | — | Armed, Government |
| 8 | `grp-peoples-police` | پلیس ملی مردمی | People’s National Police | `Group` | 1 | — | Armed, Government |
| 9 | `grp-virjustice` | ویرجاستیس | VirJustice | `Group` | 1 | — | Armed, Government |
| 10 | `grp-virbanco` | ویربانکو | VirBanco | `Group` | 1 | — | Business, Government |
| 11 | `grp-mercantile-bank` | بانک مرکانتیل | Mercantile Bank | `Group` | 1 | — | Business |
| 12 | `grp-pdv` | نفت ویرتوالیا | Petroleos de Virtualia | `Group` | 1 | — | Business, Government |
| 13 | `grp-medias-populares` | رسانهٔ مردمی | Medias Populares | `Group` | 1 | — | Government, Media |
| 14 | `grp-planetas-noticias` | پلانتاس نوتیسیاس | Planetas Noticias | `Group` | 1 | — | Business, Media |
| 15 | `grp-virtv` | ویر تی‌وی | VirTV | `Group` | 1 | — | Business, Media |
| 16 | `grp-mundovision` | موندوویزیون | Mundovision | `Group` | 1 | — | Business, Media |
| 17 | `grp-grupo-mendez` | گروه مِندِز | Grupo Mendez | `Group` | 1 | — | Business |
| 18 | `grp-nwu` | اتحادیهٔ ملی کارگران | National Worker’s Union | `Group` | 1 | — | Social |
| 19 | `grp-wfv` | فدراسیون کارگران ویرتوالیا | Worker’s Federation of Virtualia | `Group` | 1 | — | Social |
| 20 | `grp-chambers-commerce` | فدراسیون اتاق‌های بازرگانی | Federation of Chambers of Commerce | `Group` | 1 | — | Business, Social |
| 21 | `grp-facevalume` | فیس‌والیوم | Facevalume | `Group` | 1 | — | Social, Media |
| 22 | `grp-church-new-lighter` | کلیسای فندک نو | Church of the New Lighter | `Group` | 1 | — | Social, Criminal |
| 23 | `grp-golden-cartel` | کارتل طلایی | Golden Cartel | `Group` | 1 | — | Armed, Business, Criminal |
| 24 | `grp-vado-family` | خاندان وادو | Vado Family | `Group` | 1 | — | Armed, Business, Criminal |
| 25 | `grp-sinaloa-cartel` | کارتل سینالوآ | Sinaloa Cartel | `Group` | 1 | — | Armed, Business, Criminal |
| 26 | `grp-plf` | نیروهای آزادی‌بخش مردمی | Popular Liberation Forces | `Group` | 1 | — | Armed, Social, Criminal |
| 27 | `grp-republican-movement` | جنبش جمهوری‌خواه | Republican Movement | `Group` | 1 | — | Social |
| 28 | `grp-udp` | حزب دموکرات متحد | United Democratic Party | `Group` | 1 | — | Social |
| 29 | `grp-new-day-party` | حزب روز نو | New Day Party | `Group` | 1 | — | Social |
| 30 | `grp-party-forgotten` | حزب فراموش‌شدگان | Party of the Forgotten | `Group` | 1 | — | Social |
| 31 | `grp-council-communities` | شورای محله‌ها | Council of Communities | `Group` | 1 | — | Government, Social |
| 32 | `rem-sequence-play` | کارت یادآور ترتیب بازی | Sequence of Play Reminder Card | `Reminder` | 5 | — | — |
| 33 | `per-eduardo` | ادواردو اسکریتوریو | Eduardo Scritorio | `Personality` | 1 | — | Government |
| 34 | `per-chico` | چیکو ووئگارا | Chico Vuegara | `Personality` | 1 | — | Media |
| 35 | `per-emilia` | امیلیا پرساریو | Emilia Presario | `Personality` | 1 | — | Business |
| 36 | `per-ernesto` | ارنستو یاوس | Ernesto Llaves | `Personality` | 1 | — | Social |
| 37 | `per-ofelia` | اوفلیا سیسنه‌میِردا | Ofelia Cisnemierda | `Personality` | 1 | — | Media |
| 38 | `per-santiago` | سانتیاگو تافادور | Santiago Tafador | `Personality` | 1 | — | Criminal |
| 39 | `per-mostaza` | سرهنگ موستازا | Colonel Mostaza | `Personality` | 1 | — | Government |
| 40 | `per-mecer` | سروان مِسِر | Captain Mecer | `Personality` | 1 | — | Government |
| 41 | `per-francisco` | فرانسیسکو کورادور | Francisco Curador | `Personality` | 1 | — | Social |
| 42 | `per-gilberto` | خیلبرتو لودومبره | Gilberto Lodombre | `Personality` | 1 | — | Business |
| 43 | `per-richie` | ریچی ریکاردو | Richie Ricardo | `Personality` | 1 | — | Criminal |
| 44 | `per-luis` | لوئیس لیبرتا | Luis Libreta | `Personality` | 1 | — | Media |
| 45 | `per-sonia` | سونیا ددومایور | Sonia Dedomayor | `Personality` | 1 | — | Social |
| 46 | `per-tomas` | توماس ترامپاخو | Tomas Trampajo | `Personality` | 1 | — | Business |
| 47 | `per-soplete` | «ال سوپلته» | “El Soplete” | `Personality` | 1 | — | Criminal |
| 48 | `agt-alberto` | آلبرتو | Alberto | `Agent` | 1 | — | Criminal |
| 49 | `agt-beto` | بتو | Beto | `Agent` | 1 | — | Social |
| 50 | `agt-carlos` | کارلوس | Carlos | `Agent` | 1 | — | Business |
| 51 | `agt-diego` | دیِگو | Diego | `Agent` | 1 | — | Social |
| 52 | `agt-esteban` | استبان | Esteban | `Agent` | 1 | — | Government |
| 53 | `agt-felipe` | فلیپه | Felipe | `Agent` | 1 | — | Business |
| 54 | `agt-guillermo` | گیرمو | Guillermo | `Agent` | 1 | — | Criminal |
| 55 | `agt-herve` | اِروه | Herve | `Agent` | 1 | — | Media |
| 56 | `agt-inez` | اینِس | Inez | `Agent` | 1 | — | Government |
| 57 | `agt-juanita` | خوانیتا | Juanita | `Agent` | 1 | — | Government |
| 58 | `agt-kiara` | کیارا | Kiara | `Agent` | 1 | — | Criminal |
| 59 | `agt-lucia` | لوسیا | Lucia | `Agent` | 1 | — | Media |
| 60 | `agt-marisol` | ماریسول | Marisol | `Agent` | 1 | — | Media |
| 61 | `agt-natalia` | ناتالیا | Natalia | `Agent` | 1 | — | Business |
| 62 | `agt-olivia` | اولیویا | Olivia | `Agent` | 1 | — | Social |
| 63 | `crs-security-budget` | بودجهٔ امنیتی | Security Budget | `Crisis` | 1 | 2 | Armed, Government |
| 64 | `crs-foreign-pressure` | فشارهای خارجی | Foreign Pressure | `Crisis` | 1 | 2 | Armed, Government |
| 65 | `crs-infrastructure-decay` | فرسودگی زیرساخت‌ها | Infrastructure Decay | `Crisis` | 1 | 2 | Criminal, Government |
| 66 | `crs-strikes` | اعتصاب‌ها | Strikes | `Crisis` | 1 | 2 | Armed, Business, Government |
| 67 | `crs-tax-reform` | اصلاح مالیاتی | Tax Reform | `Crisis` | 1 | 2 | Business, Government |
| 68 | `crs-housing-crisis` | بحران مسکن | Housing Crisis | `Crisis` | 1 | 1 | Business, Social |
| 69 | `crs-unemployment` | بیکاری | Unemployment | `Crisis` | 1 | 2 | Business, Social |
| 70 | `crs-corruption` | فساد | Corruption | `Crisis` | 1 | 2 | Armed, Business, Criminal |
| 71 | `crs-inflation` | تورم | Inflation | `Crisis` | 1 | 2 | Business, Government |
| 72 | `crs-food-supply` | تأمین مواد غذایی | Food Supply | `Crisis` | 1 | 2 | Business, Social |
| 73 | `crs-crime` | جرم و جنایت | Crime | `Crisis` | 1 | 2 | Armed, Criminal |
| 74 | `crs-poverty` | فقر | Poverty | `Crisis` | 1 | 2 | Criminal, Social |
| 75 | `crs-democratic-reform` | اصلاحات دموکراتیک | Democratic Reform | `Crisis` | 1 | 2 | Government, Media |
| 76 | `crs-basic-education` | آموزش پایه | Basic Education | `Crisis` | 1 | 1 | Business, Social |
| 77 | `crs-post-secondary` | آموزش پس از متوسطه | Post-Secondary Education | `Crisis` | 1 | 1 | Business, Social |
| 78 | `crs-campaign-finance` | رسوایی تأمین مالی کارزار انتخاباتی | Campaign Finance Scandal | `Crisis` | 1 | 2 | Government, Media |
| 79 | `crs-national-identity` | بحران هویت ملی | National Identity Crisis | `Crisis` | 1 | 1 | Media, Social |
| 80 | `crs-telenovela` | رسوایی تله‌نوولا | Telenovela Scandal | `Crisis` | 1 | 1 | Media, Social |
| 81 | `crs-foreign-policy` | بحران سیاست خارجی | Foreign Policy Crisis | `Crisis` | 1 | 2 | Armed, Government |
| 82 | `crs-border-incident` | درگیری مرزی | Border Incident | `Crisis` | 1 | 2 | Armed, Government |
| 83 | `crs-censorship` | سانسور | Censorship | `Crisis` | 1 | 1 | Media, Social |
| 84 | `crs-national-election` | انتخابات سراسری | National Election | `Crisis` | 1 | 2 | Government, Media, Social |
| 85 | `crs-prison-riots` | شورش‌های زندان | Prison Riots | `Crisis` | 1 | 2 | Armed, Criminal |
| 86 | `crs-municipal-elections` | انتخابات شهری | Municipal Elections | `Crisis` | 1 | 2 | Government, Media |
| 87 | `ps-law-disorder` | قانون و آشوب | Law and Disorder | `PowerShift` | 1 | — | — |
| 88 | `ps-cyber-chaos` | آشوب سایبری | Cyber Chaos | `PowerShift` | 1 | — | — |
| 89 | `ps-global-slump` | رکود جهانی | Global Slump | `PowerShift` | 1 | — | — |
| 90 | `ps-political-tribalism` | قبیله‌گرایی سیاسی | Political Tribalism | `PowerShift` | 1 | — | — |
| 91 | `ps-comms-failures` | اختلال ارتباطات | Communications Failures | `PowerShift` | 1 | — | — |
| 92 | `ps-help-thy-neighbor` | به همسایه‌ات کمک کن | Help Thy Neighbor | `PowerShift` | 1 | — | — |
| 93 | `sr-bus-crim-gov` | مرحلهٔ امتیازشماری (تجاری، تبهکار، دولتی) | Scoring Round (Business / Criminal / Government) | `ScoringRound` | 1 | — | Business, Criminal, Government |
| 94 | `sr-gov-med-soc` | مرحلهٔ امتیازشماری (دولتی، رسانه، اجتماعی) | Scoring Round (Government / Media / Social) | `ScoringRound` | 1 | — | Government, Media, Social |
| 95 | `sr-arm-bus-crim` | مرحلهٔ امتیازشماری (نظامی، تجاری، تبهکار) | Scoring Round (Armed / Business / Criminal) | `ScoringRound` | 1 | — | Armed, Business, Criminal |
| 96 | `sr-arm-med-soc` | مرحلهٔ امتیازشماری (نظامی، رسانه، اجتماعی) | Scoring Round (Armed / Media / Social) | `ScoringRound` | 1 | — | Armed, Media, Social |
| 97 | `ha-social-justice` | عدالت اجتماعی | Social Justice | `HiddenAgenda` | 1 | — | Social |
| 98 | `ha-hard-power` | قدرت سخت | Hard Power | `HiddenAgenda` | 1 | — | Armed |
| 99 | `ha-soft-power` | قدرت نرم | Soft Power | `HiddenAgenda` | 1 | — | Social, Government |
| 100 | `ha-all-business` | یکسره اقتصادی | All Business | `HiddenAgenda` | 1 | — | Business |
| 101 | `ha-all-seeing-empire` | امپراتوری همه‌بین | All-Seeing Empire | `HiddenAgenda` | 1 | — | Media |
| 102 | `ha-collector` | مجموعه‌دار | Collector | `HiddenAgenda` | 1 | — | — |
| 103 | `ha-coalition-builder` | ائتلاف‌ساز | Coalition Builder | `HiddenAgenda` | 1 | — | — |
| 104 | `ha-crisis-monger` | بحران‌افروز | Crisis-monger | `HiddenAgenda` | 1 | — | — |
