import json,glob,re,collections,sys,difflib
val=json.load(open('val_all.json'))
train=[r['row'] for f in sorted(glob.glob('train/*.json')) for r in json.load(open(f))['rows']]
TARGET={'Social & Preventive Medicine','Pediatrics','Gynaecology & Obstetrics'}
# community-level topic buckets (given keyword list + a few ASHA-curriculum synonyms)
TOPICS=[
 ('immunization', r'immuni|vaccin|cold chain|\bbcg\b|\bopv\b|\bdpt\b|pentavalent|measles|polio|tetanus toxoid'),
 ('diarrhoea_ors', r'diarrh|\bors\b|oral rehydration|dehydrat|\bzinc\b'),
 ('malaria', r'malaria|anophel|mosquito|\brdt\b|chloroquine|artesunate'),
 ('tuberculosis', r'tubercul|\btb\b|\bdots\b|sputum|\brntcp\b|\bntep\b'),
 ('family_planning', r'family planning|contracept|\biucd\b|copper ?t|condom|oral pill|\bocp|sterili[sz]ation|vasectomy|tubectomy|spacing'),
 ('newborn_care', r'newborn|neonat|low birth weight|\blbw\b|kangaroo|hypothermia|cord care|breast ?feed|breast milk|colostrum|exclusive breast'),
 ('maternal_antenatal', r'pregnan|antenatal|\banc\b|postnatal|delivery|labou?r|institutional|janani|\bjsy\b|maternal|eclampsia|\bpph\b|haemorrhage|hemorrhage|\bifa\b|folic'),
 ('nutrition_anaemia', r'nutrition|malnutrition|anaemi|anemi|kwashiorkor|marasmus|vitamin a|iodine|weaning|complementary feed|growth chart|growth monitor|\bicds\b|anganwadi|mid-?day meal|stunting|wasting'),
 ('hygiene_sanitation', r'hygien|sanitation|latrine|chlorinat|hand ?wash|safe water|drinking water|bleaching'),
 ('fever_danger_signs', r'fever|danger sign|\bari\b|pneumonia|fast breathing|chest indrawing|\bimnci\b|convulsion'),
 ('first_aid', r'first aid|snake ?bite|dog ?bite|rabies|burns?\b|drowning|poisoning'),
]
# specialist cues to drop
DROP=re.compile(r'\bdose\b|dosage|\bmg\b|mg/kg|\bmcg\b|\biu/|histolog|histopath|biopsy|microscop|\bstain|surgery|surgical|operation|incision|laparoscop|\bct\b|\bmri\b|x-?ray|radiograph|karyotyp|chromosom|\bgene\b|mutation|translocation|carcinoma|tumou?r|malignan|lymphoma|sarcoma|\w+\'s (sign|syndrome|disease|triad|test|maneuver|manoeuvre|operation|procedure)|shown|image|figure|picture|following graph|ivf|ovarian reserve|doppler|amniocentesis|cordocentesis|chorionic villus|hysterectomy|caesarean|cesarean|forceps|ventouse|episiotomy|tocolytic|magnesium sulph|methotrexate|epidural|anaesth|anesthes|ultrasonograph|\busg\b|chemotherap|endometrio|in vitro|hirsut|infertil|\becg\b|\blh\b|\bfsh\b|androgen|estrogen|oestrogen|progesterone|hormone|serum|ferritin|investigation|most sensitive|calculate|\brate\b|ratio|presents? with|casualty|azotem|petech|ventric|cardiac|heart disease|eisenmenger|rh.negative|anti ?d\b|podalic|porphyr|myositis|implant|ulipristal|partograph|\bcvs\b|accreta|ectopic|molar|hydatidiform|gestational trophoblast|\bpcos\b|meningit|encephal|nephro|renal|hepat(ic|itis) [a-e] virus|\bhiv\b|syphil|gonorr|torch|toxoplasm|rubella|cmv|cytomegalo|chickenpox|varicella|thyroid|diabet|insulin|lupus|antiphospholipid|thalass|sickle|haemophil|hemophil|kernicter|phototherap|exchange transfusion|ventilat|surfactant|intubat|apgar score of|biophysical|non.stress|ctg|fetal heart rate|bishop|cervical (dilat|length)|serolog|elisa|pcr\b|culture|antibod|immunoglobulin|igg|igm|september|march 20|year \d{4}', re.I)
# epidemiology-trivia that an ASHA would not need (still SPM but research-stat)
STATS=re.compile(r'sensitivity|specificity|odds ratio|relative risk|attributable risk|confidence interval|standard deviation|p value|chi.square|regression|cohort study|case control|randomi[sz]ed|bias|screening test|predictive value|incidence rate|census|life table|demograph', re.I)
CORE=re.compile(r'\basha\b|\banm\b|anganwadi|\baww\b|health worker|\bors\b|oral rehydration|breast|colostrum|cold chain|vaccin|immuni[sz]ation schedule|\bifa\b|iron|folic|kangaroo|danger sign|home|community|village|programme|program|scheme|\bjsy\b|janani|imnci|\bdots\b|ntep|rntcp|nvbdcp|bed ?net|mosquito|latrine|hand ?wash|chlorin|vitamin a|growth|birth weight|\bmuac\b|mid.upper arm|condom|iucd|copper|oral pill|sterili[sz]ation|spacing|first aid|snake|dog bite|burn|hypothermia|warm|weaning|complementary|anaemi|anemi|diarrh|dehydrat|fever|cough|sputum|safe water|drinking water|sanitation|hygien|antenatal|\banc\b|tetanus|postnatal|institutional delivery|skilled birth|cord|exclusive', re.I)
def topic(q):
    t=[name for name,p in TOPICS if re.search(p,q,re.I)]
    return t
def clean(s): return (s or '').strip()
out=[];seen=set();cnt=collections.Counter();why=collections.Counter()
def consider(r,split):
    q=clean(r['question']); opts=[clean(r[k]) for k in ('opa','opb','opc','opd')]
    if r['subject_name'] not in TARGET: why['subject']+=1; return
    if r['cop'] not in (0,1,2,3) or not all(opts): why['bad_answer']+=1; return
    full=q+' '+' '.join(opts)
    t=topic(q)
    if not t: why['no_keyword']+=1; return
    if DROP.search(full): why['specialist']+=1; return
    if STATS.search(full): why['stats']+=1; return
    score=len(CORE.findall(q))+(1 if r['subject_name']=='Social & Preventive Medicine' else 0)
    if score<1: why['low_score']+=1; return
    key=re.sub(r'\W+','',q.lower())
    if key in seen: why['dup']+=1; return
    seen.add(key)
    exp=clean(r.get('exp')); 
    out.append({'id':f"medmcqa-{split}-{r['id']}",'question':q,'options':opts,'answer_index':r['cop'],
                'subject':r['subject_name'],'topic':t[0],'topics':t,'medmcqa_topic':r.get('topic_name'),
                'explanation':exp or None,'source':f'MedMCQA ({split} split), openlifescienceai/medmcqa, Apache-2.0 (HF) / MIT (GitHub)',
                'choice_type':r.get('choice_type'),'split':split,'asha_score':score})
for r in val: consider(r,'validation')
nval=len(out); vwhy=dict(why)
for r in train: consider(r,'train')
print('validation matches',nval, vwhy); print('train+val matches total',len(out), dict(why))
# select up to 600: all validation, then balance train by topic round-robin
sel=out[:nval]
pool=collections.defaultdict(list)
for r in sorted(out[nval:],key=lambda r:-r['asha_score']): pool[r['topic']].append(r)
while len(sel)<600 and any(pool.values()):
    for k in sorted(pool):
        while pool[k] and len(sel)<600:
            c=pool[k].pop(0)
            if any(difflib.SequenceMatcher(None,c['question'].lower(),x['question'].lower()).ratio()>0.85 for x in sel): why['near_dup']+=1; continue
            sel.append(c); break
print('near_dup dropped',why['near_dup']); print('selected',len(sel), collections.Counter(r['split'] for r in sel))
print('topics',collections.Counter(r['topic'] for r in sel).most_common())
print('subjects',collections.Counter(r['subject'] for r in sel).most_common())
print('choice_type',collections.Counter(r['choice_type'] for r in sel), 'with_exp',sum(1 for r in sel if r['explanation']))
print('all-train-pool by topic',{k:len(v)+sum(1 for s in sel if s['topic']==k and s['split']=='train') for k,v in pool.items()})
with open(sys.argv[1],'w') as f:
    for r in sel: f.write(json.dumps(r,ensure_ascii=False)+'\n')
