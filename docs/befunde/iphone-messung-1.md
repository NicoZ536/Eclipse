# Messung am iPhone, 31.12. (Fassung 88 oder 89)

Erste Messung am echten Gerät: iPhone 15 Pro, Safari im Querformat, `?messen`. Auswertung oben, Rohdaten unten.

## So ist der Bericht zu lesen
Die Grafikprobe lief dreimal und verfälscht große Teile. Nachgespielt in WebKit und Chromium: „leere Szene“ ergibt genau 10 Aufrufe und 0 Dreiecke, „halb so viele Bildpunkte“ 1,59 statt 2,25 (oder 1,69).

| Sekunden | Was lief |
|---|---|
| 30–60 | Probe 1 im Menü, zwei Runden zu 15 s |
| 60 bis rund 110 | Wege-Vergleich 1: gibt viermal den Grafikkontext ab, danach entsteht alles neu. Darin liegt „18 s ohne Bild“ (Laden oder Seite im Hintergrund, unklar) |
| rund 110–158 | **freies Spiel** |
| 159–189 | Probe 2 |
| 189 bis rund 229 | Wege-Vergleich 2, Aussetzer bei 189, 200, 210, 220 s |
| rund 229–241 | **freies Spiel** |
| 241–271 | Probe 3 |
| 271 bis rund 311 | Wege-Vergleich 3, Aussetzer bei 271, 281, 291, 301 s |

- Die Aussetzer von 230 bis 500 ms im Zehn-Sekunden-Takt stammen vom Vergleich, nicht vom Spiel.
- Fehlende Figuren und ein leeres oder schwarzes Bild sind Teil der Probe. Nach der Probe war in WebKit alles wieder da.

## Was für das freie Spiel gilt
1. **Bildtakt falsch erkannt:** 48 bis 240 Hz, dazu „jeder 2.–4.“. Nachgestellt mit `Pacer` allein: Weckrufe alle 21,5 ms mit 8 ms Streuung ergeben 240/4, 240/1, 180, 144 und 48 Hz und übersprungene Weckrufe.
2. **Grafikzeit 17 bis 26 ms** bei 38–51 Aufrufen, rund 100 000 Dreiecken und 2–3 ms Rechenzeit, dazu 45–57 Bilder je Sekunde. Während der Probe („volles Bild“) waren es 14 ms und rund 60 Bilder. Warum derselbe Ort in der Probe billiger ist, ist offen (Messung alle 0,1 statt 1 s, Regler ruhen, Held steht still, Takt des Grafikchips).
3. **Schärfe** ab 130 s bei 0,75 bis 0,92, kommt nicht zurück.
4. **Einzelne Aussetzer** 119 ms (155 s) und 537 ms (157 s), Ursache unbekannt: Der Bericht hebt nur die letzten 60 Hänger auf, nicht die längsten.
5. **Die Probe unterscheidet zu wenig:** Vier Varianten ergeben genau 14,0 ms, die leere Szene 7,0. Die Nachfrage kommt nur alle paar ms an.
6. **Sparsamer Weg zur Grafik (B):** Unterschied (−1,0 ms) kleiner als die Streuung der A-Abschnitte (8 und 11 ms). Kein belegter Gewinn.

## Rohdaten
```
ROGUE DUO – Leistungsbericht
Browser: Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3.1 Mobile/15E148 Safari/604.1
Bildschirm: 852 x 283 Punkte, Dichte 3, 4 Kerne, Apple GPU
Stufe: medium (automatisch), Kantenglättung 2, Schatten 1024, Bildrate automatisch, für diese Karte 60

Sekunde	Anzeige Hz	jeder	Bilder/s	längstes ms	Rechnen ms	Grafik ms	Schärfe	Pixel/Punkt	gebremst	Aufrufe	Dreiecke k	Ort
1-1	0	1	1	854	802.0	29	1.00	2.25		24	92	Menü
2-2	60	1	52	146	3.0	7	1.00	2.25		24	92	Menü
4-12	60	1	59	72	1.7	12	1.00	2.25		24	92	Menü
15-15	60	1	47	157	2.0	15	1.00	2.25		21	72	Menü
16-16	60	1	60	25	4.0	8	1.00	2.25		21	72	Menü
17-17	60	1	31	468	2.0	13	1.00	2.25		21	72	Menü
18-19	60	1	53	98	4.0	10	1.00	2.25		21	72	Menü
20-20	60	1	42	203	2.0	10	1.00	2.25		21	72	Menü
21-22	60	1	54	64	4.5	10	1.00	2.25		21	72	Menü
23-23	60	1	58	37	5.0	7	1.00	2.25		21	72	Menü
24-24	60	1	33	218	2.0	-	1.00	2.25		28	220	Menü
25-25	60	1	38	339	2.0	12	1.00	2.25		28	201	Menü
26-28	90	1	59	37	3.3	10	1.00	2.25		26	120	Menü
29-29	60	1	60	18	2.0	-	1.00	2.25		26	101	Menü
30-30	60	1	9	739	2.0	-	1.00	2.25		25	157	Menü
32-33	60	1	3	847	2.5	-	1.00	1.59		24	141	Menü
38-38	60	1	50	229	2.0	-	1.00	2.25		17	93	Menü
39-39	60	1	7	669	2.0	-	1.00	2.25		17	93	Menü
40-59	60	1	60	32	2.5	-	1.00	2.25		10	0	Menü
60-60	60	1	45	155	1.0	11	1.00	2.25		14	5	Menü
61-74	60	1	60	78	2.2	-	1.00	2.25		30	61	Menü
76-76	60	1	42	465	3.0	-	1.00	2.25		59	128	Menü
77-77	60	1	61	30	3.0	-	1.00	2.25		57	119	Menü
96-96	60	1	42	277	4.0	-	1.00	2.25		31	88	Welt
97-97	60	1	59	28	6.0	-	1.00	2.25		30	88	Welt
98-99	180	1	59	41	6.0	-	1.00	2.25		30	80	Welt
100-100	180	3	36	532	3.0	-	1.00	2.25		43	95	Welt
101-101	180	3	42	231	3.0	-	1.00	2.25		34	89	Welt
102-105	60	1	57	125	3.3	-	1.00	2.25		41	100	Welt
106-106	60	1	42	325	4.0	-	1.00	2.25		37	98	Welt
107-124	60	1	60	58	2.9	15	1.00	2.25		44	102	Welt
125-125	60	1	50	65	2.0	19	1.00	2.25		43	95	Welt
126-127	165	2	45	26	2.5	24	1.00	2.25		44	105	Welt
128-128	165	2	40	73	4.0	26	1.00	2.25		44	106	Welt
129-129	240	4	45	32	2.0	22	1.00	2.25		45	103	Welt
130-130	240	4	43	30	3.0	24	0.92	2.06		46	111	Welt
131-131	240	4	47	29	2.0	21	0.75	1.69		46	106	Welt
132-133	240	4	55	21	2.0	21	0.75	1.69		47	106	Welt
134-136	50	1	50	31	2.7	18	0.75	1.69		46	107	Welt
137-141	100	1	54	50	2.0	17	0.75	1.69		42	98	Welt
143-144	165	2	54	31	2.0	21	0.83	1.87		37	91	Welt
145-147	165	2	57	23	2.0	17	0.75	1.69		37	88	Welt
148-153	120	1	59	59	2.5	15	0.75	1.69		47	116	Welt
154-154	48	1	49	26	3.0	21	0.75	1.69		48	135	Welt
155-155	50	1	42	119	3.0	24	0.75	1.69		50	139	Welt
156-156	90	1	47	51	3.0	23	0.75	1.69		51	142	Welt
157-157	90	1	25	537	3.0	18	0.75	1.69		67	150	Welt
158-161	180	3	58	49	3.3	23	0.75	1.69		38	122	Welt
162-172	60	1	60	33	3.0	-	0.75	1.59		10	0	Welt
173-178	60	1	60	29	3.7	-	0.75	1.69		51	124	Kampf
179-185	60	1	60	28	3.0	-	0.75	1.69		34	83	Welt
186-187	60	1	59	35	2.0	-	0.75	1.69		10	0	Fenster
188-188	60	1	59	54	2.0	-	0.75	1.69		10	0	Welt
189-189	60	1	41	255	3.0	-	0.75	1.69		37	92	Welt
190-198	60	1	60	48	3.0	-	0.75	1.69		41	118	Welt
199-199	60	1	54	124	3.0	-	0.75	1.69		41	115	Welt
200-200	60	1	32	496	3.0	-	0.75	1.69		37	118	Welt
201-201	60	1	48	229	3.0	-	0.75	1.69		36	119	Welt
202-209	60	1	60	31	3.0	-	0.75	1.69		41	97	Welt
210-210	60	1	38	277	3.0	-	0.75	1.69		39	93	Welt
211-219	60	1	60	50	2.9	-	0.75	1.69		32	87	Welt
220-220	60	1	36	388	3.0	-	0.75	1.69		39	105	Welt
221-221	60	1	46	46	3.0	-	0.75	1.69		40	109	Welt
222-224	90	1	43	117	3.0	-	0.75	1.69		45	119	Kampf
225-225	90	1	47	26	3.0	-	0.75	1.69		41	113	Kampf
226-226	90	1	48	29	3.0	-	0.75	1.69		44	119	Welt
227-227	90	1	49	23	3.0	-	0.75	1.69		45	117	Kampf
228-228	48	1	49	26	3.0	-	0.75	1.69		44	106	Kampf
229-230	50	1	49	63	3.0	21	0.75	1.69		50	117	Kampf
231-235	144	2	46	30	3.0	21	0.75	1.69		45	108	Kampf
236-236	48	1	50	24	3.0	18	0.75	1.69		41	101	Kampf
237-237	50	1	52	27	3.0	20	0.75	1.69		38	94	Kampf
238-238	180	3	56	21	2.0	14	0.75	1.69		35	88	Welt
239-240	180	3	54	30	2.5	20	0.75	1.69		38	103	Kampf
241-241	180	3	49	49	2.0	-	0.75	1.69		40	100	Kampf
242-243	50	1	50	27	3.0	-	0.75	1.69		38	104	Kampf
244-255	165	2	55	29	2.0	-	0.75	1.59		10	0	Kampf
256-270	60	1	60	29	2.7	-	0.75	1.69		10	0	Kampf
271-271	60	1	40	258	3.0	-	0.75	1.69		38	93	Kampf
272-277	60	1	60	55	3.0	-	0.75	1.69		34	99	Kampf
278-280	60	1	59	39	2.3	-	0.75	1.69		38	110	Welt
281-281	60	1	32	284	3.0	-	0.75	1.69		44	124	Welt
282-283	60	1	57	88	4.0	-	0.75	1.69		57	156	Kampf
284-286	120	2	57	31	4.0	-	0.75	1.69		56	152	Kampf
287-288	60	1	60	24	3.5	-	0.75	1.69		53	148	Kampf
289-290	120	2	57	27	3.5	-	0.75	1.69		59	143	Kampf
291-291	180	3	35	320	4.0	-	0.75	1.69		54	153	Kampf
292-293	180	3	54	39	4.0	-	0.75	1.69		56	148	Kampf
294-294	180	3	49	97	4.0	-	0.75	1.69		62	175	Kampf
295-300	60	1	60	24	3.7	-	0.75	1.69		54	144	Kampf
301-301	180	3	48	131	4.0	-	0.75	1.69		59	161	Kampf
302-302	180	3	32	385	5.0	-	0.75	1.69		59	157	Kampf
303-304	180	3	52	43	5.0	-	0.75	1.69		62	174	Kampf
305-308	120	2	55	51	4.8	-	0.75	1.69		63	167	Kampf
309-309	60	1	57	27	5.0	-	0.75	1.69		63	172	Kampf
310-314	120	2	56	32	4.8	13	0.75	1.69		54	147	Kampf

Verlauf je Minute
Minute	Bilder/s Kampf	Bilder/s Ruhe	längstes ms	Hänger	Rechnen ms	Grafik ms	Hz	jeder	Schärfe	Aufrufe	Dreiecke k	Netze	Texturen	Programme	Ort	Simulation	Figuren	Umgebung	Effekte	Zeichnen	Oberfläche	Ton	Speichern	Akteure	Gebiet	DOM	Ton MB	JS MB
0	-	51	854	73	16.2	12	60	1	1.00	24	71	21	18	12	Menü	0.0	0.0	0.0	0.0	22.0	4.0	0.1	0.0	0	-	300	5	-
1	-	54	532	82	2.8	18	120	1	0.75	38	84	56	36	33	Welt	0.2	0.5	0.2	0.2	9.7	0.4	0.2	0.0	4	woods	908	37	-
2	60	57	537	51	3.0	19	60	1	0.75	38	94	35	35	26	Welt	0.2	0.5	0.3	0.1	1.7	0.4	0.2	0.0	2	woods	967	41	-
3	54	54	388	96	2.7	20	60	1	0.75	10	0	58	42	40	Welt	0.2	0.4	0.3	0.1	1.3	0.4	0.2	0.0	3	woods	1013	40	-

Hänger (Bilder über 24 ms)
Zeit	ms	Rechnen	Teile
285 s	29	3	
285 s	28	4	
286 s	31	4	
288 s	27	3	
289 s	27	4	
289 s	27	3	
290 s	27	3	
290 s	27	3	
291 s	28	3	
291 s	121	304	
291 s	320	307	Zeichnen 302, Oberfläche 1, Simulation 1, Ton 1, Figuren 1, Umgebung 1
291 s	29	3	
292 s	28	3	
292 s	28	3	
292 s	33	3	
292 s	27	5	
293 s	28	5	
293 s	39	28	Zeichnen 25, Simulation 1, Ton 1, Figuren 1
293 s	27	3	
293 s	30	5	
293 s	97	80	Zeichnen 76, Ton 2, Oberfläche 1, Figuren 1
293 s	43	30	Zeichnen 28, Simulation 1, Umgebung 1
294 s	28	3	
294 s	27	5	
294 s	29	3	
301 s	27	5	
301 s	28	3	
301 s	30	4	
301 s	131	373	
301 s	385	375	Zeichnen 371, Figuren 2, Oberfläche 1, Simulation 1
302 s	32	4	
302 s	46	34	Zeichnen 29, Figuren 2, Oberfläche 1, Simulation 1, Effekte 1
302 s	31	4	
303 s	29	5	
303 s	32	5	
304 s	31	5	
304 s	33	32	
304 s	43	34	Zeichnen 30, Oberfläche 2, Figuren 2
304 s	31	5	
305 s	29	3	
305 s	28	5	
306 s	28	4	
306 s	33	33	
306 s	46	42	Zeichnen 30, Simulation 4, Oberfläche 3, Effekte 2, Figuren 2, Ton 1
306 s	27	4	
307 s	51	5	
308 s	32	5	
308 s	27	3	
309 s	27	4	
310 s	28	4	
310 s	28	4	
311 s	27	6	
311 s	28	5	
312 s	27	5	
312 s	27	5	
312 s	27	5	
313 s	28	5	
313 s	32	12	Figuren 3, Oberfläche 2, Simulation 2, Ton 2, Zeichnen 2, Effekte 1
313 s	27	6	
314 s	31	4	

Ereignisse
12 s: 2 s ohne Bild
23 s: Karte woods
33 s: 4 s ohne Bild
69 s: 3 s ohne Bild
77 s: 18 s ohne Bild

Grafikprobe (ms je Bild, Median)
volles Bild	14.0		35 Messungen
halb so viele Bildpunkte	14.0	spart 0.0	38 Messungen
ohne neue Schattenkarte	14.0	spart 0.0	37 Messungen
ohne Leuchthof	14.0	spart 0.0	38 Messungen
ohne Figuren	14.0	spart 0.0	38 Messungen
leere Szene	7.0	spart 7.0	38 Messungen

Zwei Wege zur Grafik (A einzeln, B gesammelt; Reihenfolge A B B A)
Weg	Grafik ms	Zeichnen ms	Bilder/s	längstes ms	Messungen
A	11.00	1.57	57.6	56	112
B	10.00	1.29	58.3	31	111
B gegen A	-1.00	-0.28	+0.75
Abschnitte (Grafik/Zeichnen ms): A 11.00/1.10 · B 10.00/1.34 · B 10.00/1.28 · A 8.00/1.72
B, Programme mit ursprünglichem Text: keine
```
