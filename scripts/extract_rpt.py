"""Extract the supplied RPT tables verbatim; keep source text and week provenance."""
from pathlib import Path
import zipfile, xml.etree.ElementTree as E, json, re
from datetime import date, timedelta

ROOT=Path(__file__).resolve().parents[1]
NS={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
SUBJECTS=[('sains1','Sains',1,'KP2027'),('sains3','Sains',3,'KSSM'),('matematik1','Matematik',1,'KP2027'),('sejarah2','Sejarah',2,'KSSM')]
result=[]
for sid,name,level,curriculum in SUBJECTS:
    p=next((ROOT/'RPT MTAQ').glob(f'*{name} Tingkatan {level}*.docx'))
    with zipfile.ZipFile(p) as z: root=E.fromstring(z.read('word/document.xml'))
    weeks=[]
    for row in root.findall('.//w:tr',NS):
        cells=[[''.join(t.text or '' for t in par.findall('.//w:t',NS)).strip() for par in c.findall('w:p',NS)] for c in row.findall('w:tc',NS)]
        if len(cells)!=4 or not re.fullmatch(r'M\d{2}',cells[0][0]): continue
        week=int(cells[0][0][1:])
        start=date(2027,1,3)+timedelta(weeks=week-1)
        entries=[]
        for idx,line in enumerate(cells[2]):
            m=re.match(r'^(K?\d+\.\d+\.\d+(?:[–-]K?\d+\.\d+\.\d+)?)\s+(.+)$',line)
            if not m: continue
            code,text=m.groups()
            sk=re.match(r'K?(\d+\.\d+)\.',code).group(1)
            # History's 1.x / 2.x labels are book subtopics, NOT SK codes.
            # Only infer the parent numeric SK from the explicit SP; don't invent a SK title.
            skline=next((v for v in cells[1] if re.match(r'^'+re.escape(sk)+r'\s',v)),'') if sid!='sejarah2' else ''
            entries.append({'id':f'{sid}-{week}-{idx}','code':code,'text':text,'skCode':sk,'skText':skline[len(sk):].strip(), 'skDerived':sid=='sejarah2'})
        title=cells[1][0]
        kind='holiday' if title.startswith('CUTI') else 'exam' if title.startswith(('PEPERIKSAAN','UJIAN')) else 'orientation' if 'ORIENTASI' in title else 'lesson' if entries else 'activity'
        weeks.append({'week':week,'start':start.isoformat(),'end':(start+timedelta(days=4)).isoformat(),'dateLabel':' '.join(cells[0][1:]),'topics':cells[1],'standards':entries,'notes':cells[2],'calendarNote':' '.join(cells[3]),'kind':kind})
    assert len(weeks)==48 and [w['week'] for w in weeks]==list(range(1,49))
    result.append({'id':sid,'name':name,'level':level,'curriculum':curriculum,'source':p.name,'weeks':weeks})
dest=ROOT/'src'/'data'/'rpt.json'
dest.parent.mkdir(parents=True,exist_ok=True)
dest.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({s['id']:{'weeks':len(s['weeks']),'spEntries':sum(len(w['standards']) for w in s['weeks'])} for s in result},indent=2))
