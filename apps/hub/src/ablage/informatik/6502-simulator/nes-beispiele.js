// Zeichensatz, Kacheln und Beispielprogramme für den NES-Teil. Alles selbst gezeichnet und geschrieben.
const FONT='000000000000005F00000007000700147F147F14242A7F2A12231308646236495522500005030000001C2241000041221C00082A1C2A0808083E080800503000000808080808006060000020100804023E5149453E00427F400042615149462141454B311814127F1027454545393C4A49493001710905033649494936064949291E003636000000563600000814224100141414141400412214080201510906324979413E7E1111117E7F494949363E414141227F4141221C7F494949417F090909013E414151327F0808087F00417F41002040413F017F081422417F404040407F0204027F7F0408107F3E4141413E7F090909063E4151215E7F09192946464949493101017F01013F4040403F1F2040201F7F2018207F631408146303047804036151494543007F41410002040810200041417F0004020102044040404040';
const mir=r=>r+[...r].reverse().join('');
const FUX=['.11.....','.121....','.1221111','.1222222','12222222','12231222','12231222','13322221','.1333333','..113333','..122222','.1222333','.1122333','..122222'].map(mir);
const ART={
 0x80:[...FUX,'..12211..11221..','..1111....1111..'],0x84:[...FUX,'..12211...111...','..1111..........'],
 0x88:['...22...','...22...','.223322.','22333322','.223322.','.222222.','222..222','2......2'],
 0x89:['........','.22..22.','22322222','22222222','22222222','.222222.','..2222..','...22...'],
 0x8A:['22222222','22222222','22322232','32333233','33333333','33133333','33333313','33333333'],
 0x8B:['33333333','33331333','33333333','31333333','33333333','33333313','33313333','33333333'],
 0x8C:['11111113','33333313','33333313','33333313','11131111','33131333','33131333','33131333'],
 0x90:['........','....1111','..111111','.1111111','11111111','11111111','.1111111','........'],
 0x91:['..1111..','11111111','11111111','11111111','11111111','11111111','11111111','........'],
 0x92:['........','1111....','111111..','1111111.','11111111','11111111','1111111.','........'],
 0x93:['....2...','..2.22..','..2222.2','2.222222','22222222','22222222','22222222','22222222']};
function grundkacheln(){const c=new Uint8Array(8192);for(let i=0;i<64;i++)for(let x=0;x<5;x++){const b=parseInt(FONT.substr((i*5+x)*2,2),16);for(let y=0;y<7;y++)if(b>>y&1)c[(32+i)*16+y]|=64>>x}
  for(const k in ART){const a=ART[k],w=a[0].length/8,h=a.length/8;for(let ty=0;ty<h;ty++)for(let tx=0;tx<w;tx++)for(let y=0;y<8;y++)for(let x=0;x<8;x++){const v=+a[ty*8+y][tx*8+x]||0,o=(+k+ty*w+tx)*16+y;if(v&1)c[o]|=128>>x;if(v&2)c[o+8]|=128>>x}}return c}
const NAMEN=`tasten = $F0      ; gedrückte Tasten
alt = $F1
neu = $F2         ; gerade eben gedrückt
scroll = $F3
zaehler = $F4     ; zählt die Bilder
seite = $F5
  .org $8000
`;
const GERUEST=`
; ===== Grundgerüst, in jedem Programm gleich =====
reset:
  SEI
  CLD
  LDX #$40
  STX $4017       ; Ton-IRQ aus
  LDX #$FF
  TXS             ; Stapel einrichten
  INX             ; X = 0
  STX $2000
  STX $2001       ; Bild aus
  STX $4010
warte1:
  BIT $2002       ; Grafikchip aufwärmen
  BPL warte1
  TXA
leeren:
  STA $00,X       ; Speicher auf 0
  STA $0300,X
  INX
  BNE leeren
  LDA #$F8
verstecken:
  STA $0200,X     ; Sprites unter den Rand
  INX
  BNE verstecken
warte2:
  BIT $2002
  BPL warte2
  LDA #$3F        ; Paletten nach $3F00
  STA $2006
  LDA #$00
  STA $2006
farben:
  LDA palette,X
  STA $2007
  INX
  CPX #32
  BNE farben
  LDA #$20        ; Hintergrund leeren
  STA $2006
  LDA #$00
  STA $2006
  TAX
  LDY #8
wischen:
  STA $2007
  INX
  BNE wischen
  DEY
  BNE wischen
  JSR aufbau      ; dein Startbild
  LDA #0
  STA $2005
  STA $2005
  LDA #%10000000  ; NMI bei jedem Bild
  STA $2000
  LDA #%00011110  ; Bild und Sprites an
  STA $2001
haupt:
  JMP haupt       ; alles Weitere im NMI

nmi:              ; 60-mal pro Sekunde (PAL: 50)
  PHA
  TXA
  PHA
  TYA
  PHA
  LDA #$02
  STA $4014       ; Sprites kopieren
  INC zaehler
  JSR controller
  JSR bild        ; deine Spielrunde
  LDA #%10000000
  ORA seite
  STA $2000
  LDA scroll
  STA $2005
  LDA #0
  STA $2005
  PLA
  TAY
  PLA
  TAX
  PLA
irq:
  RTI

controller:       ; Bits: A B Sel Start
  LDA tasten      ;       hoch runter links rechts
  STA alt
  LDA #1
  STA $4016
  STA tasten
  LSR
  STA $4016
lesen:
  LDA $4016
  LSR
  ROL tasten
  BCC lesen
  LDA alt
  EOR #$FF
  AND tasten
  STA neu
  RTS

  .org $FFFA
  .word nmi, reset, irq`;
const PALETTE=`
palette:
  .byte $21,$30,$2A,$17, $21,$30,$2A,$17
  .byte $21,$30,$2A,$17, $21,$30,$2A,$17
  .byte $21,$0F,$27,$30, $21,$0F,$28,$30
  .byte $21,$0F,$16,$30, $21,$0F,$2A,$30
`;
const NESDEMO=[
{n:'Sternenregen (Spiel)',s:`; Fang die Sterne! Links und rechts
; laufen, A springt, Start beginnt.
`+NAMEN+`px = $10          ; Fuchs
py = $11
vy = $12
leben = $13
einer = $14       ; Punkte
zehner = $15
status = $17      ; 0 warten, 1 spielen, 2 Ende
zufall = $18
tempo = $19
tile = $1A
sterny = $20
sternx = $24
boden = 191

aufbau:
  LDA #$23        ; Wiese: Zeile 26
  STA $2006
  LDA #$40
  STA $2006
  LDX #32
  LDA #$8A
gras:
  STA $2007
  DEX
  BNE gras
  LDX #96
  LDA #$8B
erde:
  STA $2007
  DEX
  BNE erde
  LDA #$21        ; Wolken
  LDX #$64
  JSR wolke
  LDA #$21
  LDX #$B6
  JSR wolke
  LDX #0          ; Titel: Zeile 6
  LDA #$20
  LDY #$CA
  JSR schreibe
  LDX #start-texte
  JSR meldung
  LDA #%00001001  ; Puls 1 und Rauschen an
  STA $4015
  LDA #120
  STA px
  LDA #boden
  STA py
  LDA #$5A
  STA zufall
  RTS

wolke:
  STA $2006
  STX $2006
  LDA #$90
  STA $2007
  LDA #$91
  STA $2007
  STA $2007
  LDA #$92
  STA $2007
  RTS

meldung:          ; Zeile 10
  LDA #$21
  LDY #$49
schreibe:
  STA $2006
  STY $2006
naechstes:
  LDA texte,X
  BEQ textende
  STA $2007
  INX
  BNE naechstes
textende:
  RTS

texte:
  .byte "STERNENREGEN",0
start:
  .byte "DRUECKE  START",0
leer:
  .byte "              ",0
aus:
  .byte "  GAME OVER   ",0

bild:
  LDA status
  BEQ warten
  CMP #1
  BEQ laufen
  LDX #aus-texte  ; Status 2: Ende anzeigen
  JSR meldung
  LDA #0
  STA status
warten:
  INC zufall
  LDA neu
  AND #%00010000
  BEQ nur_malen
  LDX #leer-texte ; neues Spiel
  JSR meldung
  LDA #3
  STA leben
  LDA #0
  STA einer
  STA zehner
  LDA #1
  STA status
  STA tempo
  LDX #2
  LDY #20
verteilen:
  JSR neuer_stern
  TYA
  STA sterny,X
  CLC
  ADC #48
  TAY
  DEX
  BPL verteilen
nur_malen:
  JMP malen

laufen:
  LDA tasten
  AND #%00000001
  BEQ nicht_rechts
  LDA px
  CMP #240
  BCS nicht_rechts
  INC px
  INC px
nicht_rechts:
  LDA tasten
  AND #%00000010
  BEQ nicht_links
  LDA px
  CMP #2
  BCC nicht_links
  DEC px
  DEC px
nicht_links:
  LDA neu
  BPL kein_sprung ; Bit 7 ist Taste A
  LDA py
  CMP #boden
  BNE kein_sprung
  LDA #-7
  STA vy
  LDA #$84        ; Sprungton
  STA $4000
  LDA #$9A
  STA $4001
  LDA #$F0
  STA $4002
  LDA #$09
  STA $4003
kein_sprung:
  CLC
  LDA py
  ADC vy
  STA py
  CMP #boden
  BCC in_der_luft
  LDA #boden
  STA py
  LDA #0
  STA vy
  BEQ sterne
in_der_luft:
  LDA zaehler
  LSR
  BCS sterne
  INC vy          ; Schwerkraft

sterne:
  LDX #2
ein_stern:
  LDA sterny,X
  CLC
  ADC tempo
  STA sterny,X
  SEC             ; nah am Fuchs?
  SBC py
  CLC
  ADC #7
  CMP #22
  BCS daneben
  LDA sternx,X
  SEC
  SBC px
  CLC
  ADC #7
  CMP #22
  BCS daneben
  JSR punkt
  JMP ersetzen
daneben:
  LDA sterny,X
  CMP #202
  BCC stern_ok
  LDA #$08        ; verpasst: Rauschen
  STA $400C
  LDA #$0B
  STA $400E
  STA $400F
  DEC leben
  BNE ersetzen
  LDA #2
  STA status
  JMP malen
ersetzen:
  JSR neuer_stern
stern_ok:
  DEX
  BPL ein_stern

malen:
  LDY #$80        ; Bild 1 vom Fuchs
  LDA tasten
  AND #%00000011
  BEQ steht
  LDA zaehler
  AND #%00001000
  BEQ steht
  LDY #$84        ; Bild 2
steht:
  STY tile
  LDX #0
  LDY #0
fuchs:
  CLC
  LDA py
  ADC dy,Y
  STA $0200,X
  LDA tile
  STA $0201,X
  INC tile
  LDA #0
  STA $0202,X
  LDA px
  ADC dx,Y
  STA $0203,X
  JSR weiter4
  INY
  CPY #4
  BNE fuchs
  LDY #0
stern_malen:
  LDA status
  BEQ stern_weg
  LDA sterny,Y
  BNE stern_da
stern_weg:
  LDA #$F8
stern_da:
  STA $0200,X
  LDA #$88
  STA $0201,X
  LDA #1
  STA $0202,X
  LDA sternx,Y
  STA $0203,X
  JSR weiter4
  INY
  CPY #3
  BNE stern_malen
  LDY #0
herzen:
  LDA #16
  CPY leben
  BCC herz_da
  LDA #$F8
herz_da:
  STA $0200,X
  LDA #$89
  STA $0201,X
  LDA #2
  STA $0202,X
  LDA dreimal,Y
  STA $0203,X
  JSR weiter4
  INY
  CPY #3
  BNE herzen
  LDA zehner      ; Punkte oben rechts
  LDY #224
  JSR ziffer
  LDA einer
  LDY #232
ziffer:
  CLC
  ADC #'0'
  STA $0201,X
  LDA #16
  STA $0200,X
  LDA #0
  STA $0202,X
  TYA
  STA $0203,X
weiter4:
  INX
  INX
  INX
  INX
  RTS

punkt:
  LDA #$86        ; Klingelton
  STA $4000
  LDA #$08
  STA $4001
  LDA #$54
  STA $4002
  LDA #$08
  STA $4003
  INC einer
  LDA einer
  CMP #10
  BNE punkt_ok
  LDA #0
  STA einer
  INC zehner
  LDA zehner
  CMP #10
  BNE schneller
  LDA #9
  STA zehner
schneller:
  LDA zehner
  LSR
  BCS punkt_ok
  LDA tempo
  CMP #4
  BCS punkt_ok
  INC tempo       ; alle 20 Punkte
punkt_ok:
  RTS

neuer_stern:      ; Zufallszahl 8 bis 239
  LDA zufall
wuerfeln:
  ASL
  BCC kein_xor
  EOR #$1D
kein_xor:
  STA zufall
  CMP #240
  BCS wuerfeln
  CMP #8
  BCC wuerfeln
  STA sternx,X
  LDA #8
  STA sterny,X
  RTS

dx:
  .byte 0,8,0,8
dy:
  .byte 0,0,8,8
dreimal:
  .byte 16,26,36
`+PALETTE+GERUEST},
{n:'Hallo Welt',s:`; Schreibt Text in den Hintergrund.
; Kachelnummer = ASCII-Code
`+NAMEN+`
aufbau:
  LDA #$21        ; $21CA = Zeile 14, Spalte 10
  STA $2006
  LDA #$CA
  STA $2006
  LDX #0
schreiben:
  LDA text,X
  BEQ fertig
  STA $2007
  INX
  BNE schreiben
fertig:
  RTS

text:
  .byte "HALLO WELT!",0

bild:             ; Schriftfarbe wechseln
  LDA #$3F
  STA $2006
  LDA #$01
  STA $2006
  LDA zaehler
  LSR
  LSR
  LSR
  LSR
  AND #7
  ORA #$30
  STA $2007
  RTS
`+PALETTE+GERUEST},
{n:'Figur steuern',s:`; Ein Sprite mit dem Steuerkreuz bewegen
`+NAMEN+`x_pos = $10
y_pos = $11

aufbau:
  LDA #120
  STA x_pos
  STA y_pos
  RTS

bild:
  LDA tasten
  LSR             ; Bit 0: rechts
  BCC links
  INC x_pos
links:
  LSR             ; Bit 1: links
  BCC runter
  DEC x_pos
runter:
  LSR             ; Bit 2: runter
  BCC hoch
  INC y_pos
hoch:
  LSR             ; Bit 3: hoch
  BCC zeigen
  DEC y_pos
zeigen:
  LDA y_pos       ; Sprite 0: Y, Kachel,
  STA $0200       ; Farbe, X
  LDA #$88
  STA $0201
  LDA #1
  STA $0202
  LDA x_pos
  STA $0203
  RTS
`+PALETTE+GERUEST},
{n:'Endlos laufen (Scrolling)',s:`; Links und rechts verschieben das Bild.
; Zwei Bildseiten liegen nebeneinander.
`+NAMEN+`tile = $1A
flip = $1B

aufbau:
  LDA #$20
  JSR landschaft
  LDA #$24
landschaft:
  PHA
  CLC
  ADC #3          ; Zeile 26
  STA $2006
  LDA #$40
  STA $2006
  LDA #$8A
  LDX #32
gras:
  STA $2007
  DEX
  BNE gras
  LDA #$8B
  LDX #96
erde:
  STA $2007
  DEX
  BNE erde
  PLA
  PHA
  CLC
  ADC #3          ; Büsche: Zeile 25
  STA $2006
  LDA #$24
  STA $2006
  LDA #$93
  STA $2007
  STA $2007
  PLA
  CLC
  ADC #1          ; Wolke
  STA $2006
  LDA #$0C
  STA $2006
  LDA #$90
  STA $2007
  LDA #$91
  STA $2007
  LDA #$92
  STA $2007
  RTS

bild:
  LDA tasten
  AND #%00000001
  BEQ links
  LDA #0
  STA flip
  INC scroll
  BNE links
  LDA seite       ; andere Seite
  EOR #1
  STA seite
links:
  LDA tasten
  AND #%00000010
  BEQ fuchs
  LDA scroll
  BNE zurueck
  LDA seite
  EOR #1
  STA seite
zurueck:
  DEC scroll
fuchs:
  LDA scroll      ; Beine wechseln
  AND #%00001000
  LSR             ; 0 oder 4
  ORA #$80
  STA tile
  LDX #0
  LDY #0
teil:
  LDA dy,Y
  STA $0200,X
  LDA tile
  STA $0201,X
  INC tile
  LDA #0
  STA $0202,X
  LDA dx,Y
  STA $0203,X
  INX
  INX
  INX
  INX
  INY
  CPY #4
  BNE teil
  RTS
dx:
  .byte 120,128,120,128
dy:
  .byte 191,191,199,199
`+PALETTE+GERUEST},
{n:'Töne spielen',s:`; Jede Taste ein Ton der C-Dur-Leiter
`+NAMEN+`
aufbau:
  LDA #%00000001  ; Puls 1 einschalten
  STA $4015
  LDA #$21
  STA $2006
  LDA #$C7
  STA $2006
  LDX #0
schreiben:
  LDA text,X
  BEQ fertig
  STA $2007
  INX
  BNE schreiben
fertig:
  RTS
text:
  .byte "DRUECK EINE TASTE",0

bild:
  LDA neu
  BEQ ende        ; nichts Neues
  LDX #0
suchen:
  LSR
  BCS spielen
  INX
  BNE suchen
spielen:
  LDA #%10001000  ; Klang, ausklingend
  STA $4000
  LDA #$08
  STA $4001
  LDA tief,X      ; Tonhöhe
  STA $4002
  LDA #$08        ; Länge
  STA $4003
ende:
  RTS

; rechts links runter hoch Start Sel B A
tief:
  .byte $FD,$E1,$C9,$BD,$A9,$96,$86,$7E
`+PALETTE+GERUEST},
{n:'Farben',s:`; Hoch und runter: Himmelsfarbe ändern.
; Das NES kennt 64 Farbnummern.
`+NAMEN+`farbe = $10

aufbau:
  LDA #$21
  STA farbe
  RTS

bild:
  LDA neu
  AND #%00001000
  BEQ runter
  INC farbe
runter:
  LDA neu
  AND #%00000100
  BEQ setzen
  DEC farbe
setzen:
  LDA #$3F
  STA $2006
  LDA #$00
  STA $2006
  LDA farbe
  AND #$3F
  STA farbe
  STA $2007
  LDA #$21        ; Nummer anzeigen
  STA $2006
  LDA #$CE
  STA $2006
  LDA #'$'
  STA $2007
  LDA farbe
  LSR
  LSR
  LSR
  LSR
  TAX
  LDA hex,X
  STA $2007
  LDA farbe
  AND #$0F
  TAX
  LDA hex,X
  STA $2007
  RTS
hex:
  .byte "0123456789ABCDEF"
`+PALETTE+GERUEST}];
// Quelltext + gemalte Kacheln → fertige .nes-Datei
function baueNes(src,edits){const p=assemble(src);if(p.err)return p;const u=new Uint8Array(16+32768+8192);u.set([78,69,83,26,2,1,1]);
  for(const[a,b]of p.out){if(a<0x8000){const r=p.rows.find(r=>r.addr!=null&&r.bytes.length&&a>=r.addr&&a<r.addr+r.bytes.length);return{err:'NES-Programme müssen zwischen $8000 und $FFFF liegen, zum Beispiel mit .org $8000',line:r?r.line:0}}u[16+a-0x8000]=b}
  if(!u[16+0x7FFD])return{err:'Der Startvektor fehlt: .org $FFFA und .word nmi, reset, irq',line:p.rows.length-1};
  const c=grundkacheln();for(const k in edits||{})for(let i=0;i<16;i++)c[+k+i]=parseInt(edits[k].substr(i*2,2),16);u.set(c,16+32768);return{rom:u}}
