// Objective reading/listening content. Gap notation: sho[wn] => "sho" is shown, "wn" must be typed.
export const readSelect = [
  { topic: 'Everyday vocabulary', real: { reliable: 'able to be trusted', ancient: 'very old', improve: 'to make or become better', journey: 'a trip from one place to another', opinion: 'what someone thinks about something', brief: 'short in time or length', capture: 'to catch or record', damage: 'physical harm', observe: 'to watch carefully', genuine: 'real; sincere' }, fake: ['plander', 'greeful', 'trushing', 'moundly', 'speckful', 'drable', 'cortain', 'blenture'] },
  { topic: 'Study and daily life', real: { achieve: 'to succeed in doing something', borrow: 'to take and use something temporarily', climate: 'typical weather of a region', curious: 'eager to know', decline: 'to decrease; to refuse politely', effort: 'physical or mental energy used', flexible: 'able to change or bend easily', harvest: 'the gathering of crops', ignore: 'to pay no attention to', typical: 'usual; representative' }, fake: ['sarmful', 'quindle', 'obstrate', 'plentive', 'thrimble', 'compuse', 'relafe', 'dustive'] },
  { topic: 'Society and habits', real: { abandon: 'to leave behind', benefit: 'an advantage', consume: 'to use up; to eat or drink', distant: 'far away', evidence: 'facts that show something is true', frequent: 'happening often', generous: 'willing to give', hesitate: 'to pause before acting', impact: 'a strong effect', routine: 'a regular way of doing things' }, fake: ['flantic', 'pradual', 'incluse', 'morrent', 'serpless', 'trindful', 'gollace', 'ventical'] },
  { topic: 'Academic word list I', real: { accurate: 'correct in every detail', boundary: 'a dividing line', campaign: 'a planned series of actions', deliberate: 'done on purpose', emphasis: 'special importance', fundamental: 'basic and essential', gradual: 'happening slowly', hypothesis: 'an idea to be tested', inevitable: 'certain to happen', justify: 'to show something is right' }, fake: ['constrative', 'perlicate', 'emblorate', 'trevalent', 'insumption', 'relucid', 'gravital', 'stipulent'] },
  { topic: 'Academic word list II', real: { ambiguous: 'having more than one meaning', coherent: 'logical and consistent', diminish: 'to become smaller', exclude: 'to leave out', facilitate: 'to make easier', implicit: 'suggested but not stated', legitimate: 'lawful; reasonable', modify: 'to change slightly', notion: 'an idea or belief', persist: 'to continue despite difficulty' }, fake: ['conflurent', 'inferment', 'subdulate', 'alterance', 'veridate', 'plenitive', 'refuction', 'disparent'] },
  { topic: 'Research and argument', real: { allocate: 'to distribute for a purpose', compile: 'to collect into a list or report', deviate: 'to move away from a path', empirical: 'based on observation', fluctuate: 'to rise and fall irregularly', incentive: 'something that motivates', plausible: 'seeming reasonable', reluctant: 'unwilling', subsequent: 'coming after', undermine: 'to weaken gradually' }, fake: ['correlance', 'imbulate', 'prospectal', 'devisory', 'sustenate', 'ostensify', 'tranquilate', 'meritous'] },
  { topic: 'Advanced descriptive vocabulary', real: { alleviate: 'to make less severe', benevolent: 'kind and generous', conspicuous: 'easily noticed', deteriorate: 'to become worse', exacerbate: 'to make worse', feasible: 'possible to do', meticulous: 'extremely careful about detail', pragmatic: 'practical rather than idealistic', resilient: 'able to recover quickly', scrutinise: 'to examine closely' }, fake: ['perspicate', 'indolescent', 'magnanimate', 'surreptive', 'equivocant', 'laborient', 'prevalate', 'tenacitous'] },
  { topic: 'Advanced academic vocabulary', real: { ambivalent: 'having mixed feelings', circumvent: 'to find a way around', discrepancy: 'a difference between things that should match', eloquent: 'fluent and persuasive', inherent: 'existing as a natural part', mitigate: 'to make less harmful', notorious: 'famous for something bad', paradigm: 'a typical model or pattern', substantiate: 'to provide evidence for', ubiquitous: 'found everywhere' }, fake: ['conjecturate', 'ineffusive', 'propensive', 'allegative', 'demurrent', 'veraciate', 'opulesce', 'intrepidate'] },
  { topic: 'Sophisticated vocabulary', real: { acquiesce: 'to accept reluctantly without protest', capricious: 'changing suddenly and unpredictably', ephemeral: 'lasting a very short time', fastidious: 'very attentive to detail; hard to please', impeccable: 'faultless', juxtapose: 'to place side by side for contrast', ostensible: 'appearing true but perhaps not', precarious: 'not secure; dangerous', reciprocal: 'given or felt by each side', tenuous: 'very weak or slight' }, fake: ['lugubrate', 'perfidient', 'sagacitive', 'querulate', 'vacillent', 'trepidous', 'mendacify', 'austerical'] },
  { topic: 'Challenge vocabulary', real: { abstruse: 'difficult to understand', equivocal: 'open to more than one interpretation', idiosyncratic: 'peculiar to an individual', inexorable: 'impossible to stop', perfunctory: 'done with little effort or interest', magnanimous: 'generous and forgiving', obfuscate: 'to make unclear', quintessential: 'the most typical example', superfluous: 'more than is needed', vicarious: 'experienced through another person' }, fake: ['pernicitous', 'grandiloquate', 'munifescent', 'ineluctant', 'fortuitive', 'cognizate', 'ebullite', 'parsimonial'] },
];

// 8 sentences per set: "sentence with sho[wn]|gloss"
export const fillBlanks = [
  { topic: 'School and free time', items: [
    'Our teacher asked us to hand in the ass[ignment] before Friday.|a piece of work given to students',
    'She was so tired that she fell asl[eep] on the bus.|not awake',
    'The museum is closed for rep[airs] until next month.|work done to fix something',
    'He apo[logised] for arriving late to the meeting.|said sorry',
    'Regular exercise can red[uce] the risk of heart disease.|make smaller',
    'The weather for[ecast] says it will rain all weekend.|a prediction',
    'I could not conc[entrate] because of the noise outside.|focus attention',
    'They dec[ided] to walk instead of taking a taxi.|made a choice' ] },
  { topic: 'Travel and technology', items: [
    'Please keep your pas[sport] with you at all times during the trip.|official travel document',
    'The app allows users to dow[nload] films and watch them offline.|copy from the internet',
    'Our flight was del[ayed] by three hours because of fog.|made late',
    'The hotel receptionist rec[ommended] a restaurant near the harbour.|suggested as good',
    'Remember to cha[rge] your phone before we leave.|fill with electricity',
    'Tourists are att[racted] to the island by its white beaches.|drawn towards',
    'The website was des[igned] to be easy for children to use.|planned and created',
    'We exp[lored] the old town on foot.|travelled around to learn about' ] },
  { topic: 'Health and environment', items: [
    'Doctors adv[ise] people to drink plenty of water in hot weather.|recommend',
    'Plastic bags can take hundreds of years to dec[ompose].|break down naturally',
    'A balanced diet inc[ludes] fruit, vegetables and protein.|contains',
    'The city plans to plant ten thousand trees to imp[rove] air quality.|make better',
    'She has fully rec[overed] from her knee injury.|returned to health',
    'Many species are thr[eatened] by the loss of their habitat.|put in danger',
    'Turning off lights is a simple way to sa[ve] energy.|avoid wasting',
    'The medicine should be taken twice da[ily] after meals.|every day' ] },
  { topic: 'Education and work', items: [
    'The scholarship is ava[ilable] to students from low-income families.|able to be obtained',
    'Her presentation was well org[anised] and easy to follow.|arranged in a clear way',
    'Employers increasingly value the abi[lity] to work in a team.|skill or capacity',
    'The survey rev[ealed] that most teenagers sleep less than eight hours.|showed',
    'He gained valuable exp[erience] during his summer internship.|knowledge from doing',
    'Students are enc[ouraged] to ask questions during the lecture.|given support to do',
    'The university has a strong rep[utation] for scientific research.|general opinion people hold',
    'She man[aged] to finish the report despite the tight deadline.|succeeded in doing' ] },
  { topic: 'Science and society', items: [
    'The experiment was rep[eated] several times to confirm the results.|done again',
    'Social media has trans[formed] the way people communicate.|changed completely',
    'Researchers are trying to ide[ntify] the cause of the disease.|find out exactly',
    'The government int[roduced] a new law to protect consumers.|brought into use',
    'Rising sea levels pose a serious thr[eat] to coastal cities.|danger',
    'The two studies reached very dif[ferent] conclusions.|not the same',
    'Volunteers dist[ributed] food and blankets after the flood.|gave out',
    'There is growing con[cern] about the amount of time children spend online.|worry' ] },
  { topic: 'Culture and economy', items: [
    'The festival cel[ebrates] the region’s musical heritage.|honours with an event',
    'Tourism con[tributes] significantly to the national economy.|adds to',
    'The novel has been tran[slated] into more than forty languages.|changed into another language',
    'Prices have inc[reased] sharply over the past year.|gone up',
    'The architect pres[erved] the original features of the building.|kept safe from change',
    'Local farmers str[uggle] to compete with imported products.|find it very hard',
    'The exhibition att[empts] to explain how ancient people navigated.|tries',
    'Many traditions are passed down from one gen[eration] to the next.|people born around the same time' ] },
  { topic: 'Academic discussion', items: [
    'The findings are con[sistent] with earlier research on memory.|in agreement',
    'Critics argue that the policy will have unin[tended] consequences.|not planned',
    'The author’s argument is und[ermined] by a lack of reliable data.|weakened',
    'Urban planners must ant[icipate] the needs of a growing population.|expect and prepare for',
    'The committee reached a una[nimous] decision after a short debate.|agreed by everyone',
    'Deforestation has acc[elerated] dramatically in the last decade.|become faster',
    'It is difficult to dist[inguish] between correlation and causation.|recognise the difference',
    'The drug proved eff[ective] in the majority of patients.|producing the intended result' ] },
  { topic: 'Environment and policy', items: [
    'Governments must imp[lement] stricter regulations on emissions.|put into action',
    'The species has adapted to sur[vive] in extremely dry conditions.|stay alive',
    'Experts remain sce[ptical] about the company’s environmental claims.|doubtful',
    'Renewable sources now acc[ount] for a third of electricity production.|make up',
    'The dam would dis[place] thousands of families from the valley.|force to move',
    'Stricter laws may det[er] companies from polluting rivers.|discourage',
    'The report hig[hlights] the vulnerability of small island nations.|draws attention to',
    'Scientists warn that the damage may be irr[eversible].|impossible to undo' ] },
  { topic: 'Ideas and inference', items: [
    'Her calm tone bel[ied] the seriousness of the situation.|gave a false impression of',
    'The theory rests on the ass[umption] that consumers behave rationally.|something accepted without proof',
    'The minister’s remarks were widely int[erpreted] as a criticism of the plan.|understood',
    'Short-term gains were ach[ieved] at the expense of long-term stability.|reached',
    'The data are ins[ufficient] to support such a bold conclusion.|not enough',
    'The two leaders hold fundamentally inc[ompatible] views on trade.|unable to exist together',
    'The discovery prompted historians to rec[onsider] the accepted timeline.|think about again',
    'His success can be att[ributed] largely to persistence rather than talent.|explained as caused by' ] },
  { topic: 'Challenge sentences', items: [
    'The committee’s response was so equ[ivocal] that neither side felt reassured.|deliberately unclear',
    'Far from being sup[erfluous], the final chapter resolves the central paradox.|unnecessary',
    'The reforms were met with res[entment] among those who stood to lose influence.|bitter anger',
    'What appears to be spontaneous generosity is often mot[ivated] by self-interest.|driven',
    'The scandal ero[ded] public confidence in the institution.|gradually destroyed',
    'Her meticulous notes ena[bled] later researchers to replicate the study.|made it possible for',
    'The treaty was rat[ified] only after months of acrimonious debate.|formally approved',
    'Such generalisations obs[cure] the considerable variation within the group.|hide' ] },
];

// 3 passages per set
export const readComplete = [
  { topic: 'Everyday life', passages: [
    ['The weekend market', 'Every Saturday morning, a small market opens in the centre of our town. Farm[ers] from nearby vill[ages] bring fresh frui[t], vegetables and flow[ers] to sell. Many fami[lies] come early bec[ause] the best prod[ucts] disappear quic[kly]. People also enj[oy] meeting their neigh[bours] and trying local food.'],
    ['A new bicycle', 'Last month, Minh started cycling to school instead of taking the bus. At fir[st], the journey felt lo[ng] and tiring, but aft[er] two weeks he not[iced] a big diff[erence]. He arri[ved] at school feeling more aw[ake], and he sav[ed] money as we[ll]. Now he cannot ima[gine] travelling any other way.'],
    ['The school library', 'Our school library has changed a lot in recent years. In addi[tion] to books, it now off[ers] computers, quiet study roo[ms] and a small ca[fé]. Students can bor[row] up to five ite[ms] at a time. The libra[rian] also organises wee[kly] reading clubs, wh[ich] have become very pop[ular].'] ] },
  { topic: 'Hobbies and places', passages: [
    ['Learning to cook', 'Cooking is a useful skill that anyone can learn. Begin[ners] should start wi[th] simple reci[pes] that need only a few ingre[dients]. It is impor[tant] to read the instru[ctions] carefully bef[ore] you begin. Mistakes are nor[mal], and each one tea[ches] you something. With prac[tice], cooking becomes relaxing and creative.'],
    ['A day at the beach', 'The beach near my grandparents’ house is quiet for most of the year. In sum[mer], however, thou[sands] of visitors arr[ive] to swim and rel[ax]. Small rest[aurants] along the sho[re] serve grilled fi[sh] and cold dri[nks]. In the eve[ning], people gather to wa[tch] the sunset over the water.'],
    ['Why we need sleep', 'Sleep is essential for both the body and the mind. Wh[ile] we sleep, our mus[cles] repair them[selves] and our bra[in] organises new infor[mation]. Teen[agers] need about nine ho[urs] each night, yet ma[ny] get far le[ss]. A regular bedtime rou[tine] can make a real difference.'] ] },
  { topic: 'Nature and cities', passages: [
    ['Urban gardens', 'In many crowded cities, residents are turning empty rooftops into gardens. These gre[en] spaces prov[ide] fresh vege[tables] and help to co[ol] buildings in hot wea[ther]. They also att[ract] birds and ins[ects] that had disap[peared] from the area. For many peo[ple], gardening is a welcome bre[ak] from city stress.'],
    ['Honeybees', 'Honeybees play a vital role in food production. As they tra[vel] from flower to flo[wer], they carry pol[len] that allows pla[nts] to produce fr[uit] and seeds. With[out] bees, many cro[ps] would fail. Unfortu[nately], pesticides and dis[ease] have reduced their num[bers] in recent decades.'],
    ['The night bus', 'Night buses are an important service in large cities. They al[low] nurses, cleaners and other wor[kers] to get home saf[ely] after late shi[fts]. Although the bu[ses] run less often th[an] during the day, they co[ver] most major rou[tes]. Many cities are now rep[lacing] old vehicles with elec[tric] ones.'] ] },
  { topic: 'Learning and technology', passages: [
    ['Online courses', 'Online courses have made education accessible to millions of people. Lear[ners] can study at their own pa[ce] and review diff[icult] material as often as they ne[ed]. However, completion ra[tes] are often low, bec[ause] students must mot[ivate] themselves without a tea[cher] present. Successful learners usu[ally] set clear goals and fol[low] a fixed schedule.'],
    ['Smartphones in class', 'Whether smartphones belong in classrooms is widely debated. Suppo[rters] argue that they give stud[ents] instant acc[ess] to information and useful to[ols]. Oppo[nents] point out that noti[fications] constantly inter[rupt] concentration. Some schools have fo[und] a compromise: phones are all[owed] only for speci[fic] learning tasks.'],
    ['Reading for pleasure', 'Research suggests that reading for pleasure improves more than vocabulary. Regu[lar] readers tend to wr[ite] more fluently and under[stand] other people’s fee[lings] better. Fiction, in parti[cular], lets us exper[ience] situations we would never enco[unter] ourselves. Even twe[nty] minutes a day can pro[duce] noticeable ben[efits] over a school year.'] ] },
  { topic: 'Science topics', passages: [
    ['Coral reefs', 'Coral reefs cover less than one per cent of the ocean floor, yet they supp[ort] roughly a quarter of all mar[ine] species. Corals are actu[ally] tiny animals that bu[ild] hard skeletons over thou[sands] of years. When sea tempe[ratures] rise, corals lo[se] the algae that fe[ed] them and turn white. This pro[cess], known as bleaching, can ki[ll] entire reefs.'],
    ['The placebo effect', 'A placebo is a treatment with no active ingredient, such as a sugar pill. Surpr[isingly], patients who rec[eive] placebos often rep[ort] feeling better. Scien[tists] believe that the expec[tation] of improvement can trig[ger] real changes in the bo[dy]. For this rea[son], new medicines are always tes[ted] against a placebo to mea[sure] their true effect.'],
    ['Volcanic soil', 'Although volcanoes are dangerous, millions of people choose to live near them. The main rea[son] is the extraor[dinary] fertility of volcanic so[il]. Ash from erup[tions] contains min[erals] that help crops gr[ow] quickly. Over cent[uries], farming commu[nities] have learned to bal[ance] this advantage against the ri[sk] of disaster.'] ] },
  { topic: 'History and culture', passages: [
    ['The Silk Road', 'The Silk Road was not a single road but a network of trade routes linking Asia and Europe. Merch[ants] transported si[lk], spices and prec[ious] metals across des[erts] and mountains. Yet go[ods] were not the only thi[ngs] that travelled. Religions, inven[tions] and languages also spr[ead] along these routes, sha[ping] the cultures of entire conti[nents].'],
    ['Oral storytelling', 'Long before writing existed, communities preserved their history through storytelling. Eld[ers] memorised lengthy ta[les] and passed th[em] to younger gener[ations]. Rhythm and repe[tition] made the stories eas[ier] to remember. Today, resear[chers] record these narr[atives] because they con[tain] knowledge that might other[wise] be lost.'],
    ['The printing press', 'The invention of the printing press in the fifteenth century transformed European society. Previ[ously], books had been cop[ied] by hand, which made them rare and expen[sive]. Printing all[owed] ideas to circ[ulate] rapidly among ordi[nary] people. As lit[eracy] increased, citizens began to ques[tion] traditional auth[orities], contributing to major religious and scien[tific] change.'] ] },
  { topic: 'Environment and society', passages: [
    ['Fast fashion', 'The fast fashion industry produces inexpensive clothing at remarkable speed, but its environmental cost is considerable. Manufa[cturing] a single cotton shirt requ[ires] thousands of litres of wa[ter]. Furthermore, synth[etic] fabrics release micro[plastics] each time they are was[hed]. Because gar[ments] are discarded so quic[kly], landfill sites are overf[lowing]. Consumers can red[uce] the damage by buying fewer, more durable items.'],
    ['Rewilding', 'Rewilding is a conservation strategy that aims to restore natural processes with minimal human interference. Rat[her] than managing every sp[ecies], conservationists reint[roduce] key animals and then st[ep] back. In sev[eral] European regions, the ret[urn] of beavers has cre[ated] wetlands that sto[re] water and prevent flo[ods]. Critics, however, worry about conf[licts] with farmers.'],
    ['Noise pollution', 'Noise pollution receives far less attention than air pollution, yet its effects are significant. Const[ant] exposure to traffic noise has been lin[ked] to sleep distu[rbance] and heart dis[ease]. Wildlife suf[fers] too: birds in cities must si[ng] at higher pit[ches] to be heard. Planners can mit[igate] the problem with quieter road sur[faces] and barriers of dense vege[tation].'] ] },
  { topic: 'Psychology and economics', passages: [
    ['Decision fatigue', 'Psychologists use the term decision fatigue to describe the declining quality of choices made after a long period of decision-making. Each cho[ice], however trivial, dra[ws] on a limited supply of mental ene[rgy]. As this res[erve] is depleted, people bec[ome] more impulsive or av[oid] deciding altogether. This may exp[lain] why some leaders simp[lify] routine matters, such as what to we[ar], in order to pres[erve] their concentration.'],
    ['The gig economy', 'The gig economy refers to a labour market dominated by short-term contracts rather than permanent jobs. Advo[cates] emphasise the flexi[bility] it offers, since wor[kers] can choose when and how mu[ch] to work. Neverth[eless], such arrangements rar[ely] include sick pay or pen[sions]. Policy[makers] therefore face the chal[lenge] of protecting workers without elimi[nating] the freedom many of them value.'],
    ['Confirmation bias', 'Confirmation bias is the tendency to favour information that supports what we already believe. We no[tice] evidence that agr[ees] with us and over[look] facts that contr[adict] our views. Social media algor[ithms] intensify this ef[fect] by showing users cont[ent] similar to what they have alr[eady] liked. Recognising the bias is the fi[rst] step towards thinking more objec[tively].'] ] },
  { topic: 'Complex ideas', passages: [
    ['Linguistic relativity', 'The hypothesis of linguistic relativity proposes that the language we speak influences the way we perceive reality. Spea[kers] of languages with num[erous] terms for colours, for exa[mple], appear to disting[uish] shades more rap[idly]. Sceptics maintain that such diffe[rences] are superficial and that hu[man] cognition is essentially univ[ersal]. Current evid[ence] suggests a moderate position: language nudges thought with[out] determining it.'],
    ['The tragedy of the commons', 'The tragedy of the commons describes a situation in which individuals, acting in their own interest, exhaust a shared resource. If every fish[erman] catches as much as poss[ible], stocks coll[apse] and everyone suf[fers]. Tradit[ionally], economists recommended priva[tisation] or state regu[lation]. Later res[earch] demonstrated, however, that local commu[nities] frequently devise their own effec[tive] rules for cooperation.'],
    ['Antibiotic resistance', 'Antibiotic resistance arises when bacteria evolve the capacity to survive drugs designed to destroy them. The proc[ess] is accelerated by the exces[sive] prescription of antibiotics and their rou[tine] use in livestock farming. Infec[tions] that were once triv[ial] may consequently become life-thre[atening]. Addressing the cri[sis] demands both the devel[opment] of novel drugs and far gre[ater] restraint in using exis[ting] ones.'] ] },
  { topic: 'Challenge passages', passages: [
    ['The limits of forecasting', 'Forecasting complex systems is constrained less by inadequate data than by the systems’ inherent sensitivity. In atmos[pheric] models, minute discre[pancies] in initial measurements are ampl[ified] until predictions diverge ent[irely]. Meteor[ologists] therefore run multiple simul[ations] and express their conclu[sions] as probabilities. Paradox[ically], acknowledging uncer[tainty] in this way renders forecasts more, rather than le[ss], useful to decision-makers.'],
    ['Museums and restitution', 'Debates over the restitution of cultural artefacts have intensified in recent decades. Propo[nents] of return contend that objects acq[uired] under colonial rule were obtained without mean[ingful] consent. Insti[tutions] have countered that they safe[guard] items for a global aud[ience]. Increa[singly], however, this justif[ication] is regarded as inade[quate], and collaborative arrangements, including long-term loans, are bei[ng] negotiated.'],
    ['The paradox of choice', 'Conventional economic theory assumes that additional options invariably enhance welfare. Experi[mental] findings complicate this assum[ption]. Confronted with an abun[dance] of alternatives, consumers frequ[ently] postpone decisions or exper[ience] regret afterwards, suspecting that a supe[rior] option was overlooked. The impli[cation] is not that choice is harmful, but that its ben[efits] diminish and may ultim[ately] be outweighed by the cogn[itive] burden it imposes.'] ] },
];

// 7 sentences per set; voice letters rotate accents
export const listenType = [
  { topic: 'Everyday sentences', items: ['The library closes at six on weekdays.', 'Could you tell me where the station is?', 'My sister is learning to play the guitar.', 'We usually have dinner together on Sundays.', 'Please bring a jacket because it might get cold.', 'The film was much better than I expected.', 'He forgot to lock the door this morning.'] },
  { topic: 'School and plans', items: ['Our science project is due next Wednesday.', 'She has already finished reading the whole book.', 'I would rather walk than wait for the bus.', 'The teacher explained the answer one more time.', 'They are planning to visit their cousins in July.', 'You should write your name at the top of the page.', 'There was nobody in the classroom when I arrived.'] },
  { topic: 'Travel and services', items: ['The next train to the airport leaves in ten minutes.', 'If it rains tomorrow, the match will be cancelled.', 'I am looking for a present for my grandmother.', 'The restaurant on the corner serves excellent noodles.', 'How long have you been waiting for the doctor?', 'We need to buy some vegetables on the way home.', 'Her brother works as an engineer in Singapore.'] },
  { topic: 'Opinions and reasons', items: ['Although the test was difficult, most students passed it.', 'The government has promised to build more schools.', 'I had never seen such a beautiful sunset before.', 'Many people prefer shopping online because it saves time.', 'The meeting has been postponed until further notice.', 'She suggested that we take a different route.', 'Recycling is one of the easiest ways to reduce waste.'] },
  { topic: 'Study and science', items: ['The results of the experiment surprised the entire team.', 'Students who read regularly tend to write more accurately.', 'By the time we arrived, the lecture had already started.', 'Scientists are still searching for a cure for the disease.', 'The museum offers free admission on the first Sunday of every month.', 'It is essential to check your sources before sharing information.', 'Neither the manager nor the staff knew about the change.'] },
  { topic: 'Society and environment', items: ['The population of the city has doubled in the last twenty years.', 'Unless we act quickly, the damage could become permanent.', 'Public transport is far more efficient than private cars.', 'The charity relies entirely on donations from local businesses.', 'Had I known about the traffic, I would have left earlier.', 'Rising temperatures are affecting crops across the region.', 'The documentary raised awareness of plastic pollution in the oceans.'] },
  { topic: 'Academic statements', items: ['The professor emphasised the importance of citing reliable evidence.', 'Economic growth does not necessarily lead to greater happiness.', 'The archaeologists uncovered pottery dating back three thousand years.', 'Participants were required to complete a questionnaire beforehand.', 'Not only did she win the competition, but she also broke the record.', 'Several factors contributed to the decline of the ancient civilisation.', 'The researchers acknowledged the limitations of their methodology.'] },
  { topic: 'Complex structures', items: ['The committee is expected to announce its recommendations by the end of the quarter.', 'Seldom have scientists observed such a rapid change in the ecosystem.', 'What distinguishes this theory from earlier ones is its simplicity.', 'The legislation was introduced in response to widespread public concern.', 'Students whose assignments are submitted late will lose marks.', 'It remains unclear whether the benefits outweigh the potential risks.', 'The architecture reflects a blend of traditional and contemporary influences.'] },
  { topic: 'Advanced academic sentences', items: ['The hypothesis was subsequently abandoned owing to insufficient evidence.', 'Contrary to popular belief, multitasking significantly reduces productivity.', 'The phenomenon can be attributed to a combination of genetic and environmental factors.', 'Under no circumstances should the samples be exposed to direct sunlight.', 'The author deliberately leaves the ending open to interpretation.', 'Biodiversity loss threatens the stability of entire food chains.', 'The negotiations collapsed after neither side was willing to compromise.'] },
  { topic: 'Challenge sentences', items: ['The apparent contradiction disappears once the underlying assumptions are examined.', 'Had the precautions been implemented earlier, the outbreak might have been contained.', 'The findings, though preliminary, challenge the prevailing consensus among economists.', 'Irrespective of their background, all applicants are assessed according to identical criteria.', 'The speaker’s rhetoric obscured the absence of any substantive proposals.', 'Urbanisation has simultaneously alleviated poverty and exacerbated inequality.', 'So intricate was the mechanism that few engineers could replicate it.'] },
];
