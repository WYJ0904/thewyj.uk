import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {sanitizeWrongBook,updateWrongEntry,wrongEntryKey,filterWrongBookByLanguage,mergeWrongBooks} from '../../js/language/wrong-book.js';
import {WRONG_REVIEW_ALGORITHM, REVIEW_DAY, REVIEW_INTERVALS, replayWrongReview,reduceWrongReview,initialWrongReview,orderWrongReview,mergeWrongReview,wrongReviewView} from '../../js/language/wrong-review.js';
import {evaluateLocalMeaning,evaluateDictation,sanitizeQuestionFeedback} from '../../js/language/quiz.js';
import {mergeLearningRecord} from '../../functions/_lib/task11-model.mjs';

let groups=0;
const check=label=>console.log(`PASS ${++groups}: ${label}`);
const event=(day,correct=true,kind='answer',id=crypto.randomUUID())=>({id,at:new Date(Date.UTC(2026,0,1)+day*REVIEW_DAY).toISOString(),correct,kind});
const info=(events=[],wrong_count=3)=>sanitizeWrongBook({apple:{wrong_count,correct_answer:'苹果',language:'english',review:{version:1,algorithm:WRONG_REVIEW_ALGORITHM,events}}}).apple;
let events=[event(0)],view=wrongReviewView(info(events),Date.UTC(2026,0,1));
assert.equal(view.effective,1);assert.equal(view.mastered,false);assert.ok(view.next_review_at);assert.equal(info(events).wrong_count,3);
check('first correct answer retains errors and schedules the next review without mastery');
events.push(...Array.from({length:50},(_,index)=>({...event(0),at:new Date(Date.UTC(2026,0,1)+index*1000).toISOString()})));
view=replayWrongReview(events);assert.equal(view.effective,1);assert.equal(view.score,20);
assert.deepEqual(replayWrongReview([...events,...events]),view);
check('rapid clicks, refresh replays and duplicate events cannot farm effective evidence');
events=[event(0),event(1),event(4),event(11),event(25)];view=replayWrongReview(events);
assert.equal(view.mastered,true);assert.equal(view.score,100);assert.equal(view.days.length,5);
assert.equal(Date.parse(view.next_review_at)-Date.parse(events.at(-1).at),REVIEW_INTERVALS[4]);
events.push(event(26,false));view=replayWrongReview(events);assert.equal(view.mastered,false);assert.equal(view.streak,0);
assert.ok(wrongReviewView(info(events),Date.UTC(2026,0,28)).due);
check('five spaced days master an item; a later error immediately restores urgency');
const failure=event(0,false),correction={...event(1,true,'correction'),corrects:failure.id};
view=replayWrongReview([failure,correction]);assert.equal(view.incorrect,0);assert.equal(view.correct,0);assert.equal(view.effective,0);
assert.equal(view.corrected,1);
check('manual correction excludes the mistaken verdict and grants no positive mastery');
const one=info([event(0,false)]),two=info([event(1)]);
const merged=mergeWrongBooks({apple:one},{apple:two}).apple;
assert.equal(merged.review.events.length,2);assert.deepEqual(mergeWrongReview(one.review,two.review),mergeWrongReview(two.review,one.review));
const context={console,TextEncoder,TextDecoder,Uint8Array,Buffer,btoa,atob,crypto,Date,setTimeout,clearTimeout};context.globalThis=context;
vm.runInNewContext(readFileSync(new URL('../../learning-sync.js',import.meta.url),'utf8'),context);
assert.equal(context.WYJLearningSync.mergePayload('wrong_book',one,two).review.events.length,2);
const canonical=mergeLearningRecord({payload_json:JSON.stringify(one),server_version:1,updated_at:failure.at,client_id:'a',client_version:'1'},
  {data_type:'wrong_book',payload:two,base_server_version:0,updated_at:event(1).at,client_id:'b',client_version:'1'});
assert.equal(canonical.canonical.payload.review.events.length,2);
check('sanitizing, JSON export/import, Task11 client merge and server conflicts retain distinct evidence');
for(const language of ['english','japanese'])for(const questionType of ['meaning','dictation'])for(const gradingMode of ['normal','strict','lenient']){
  const word=language==='english'?'apple':'学校',book={};
  updateWrongEntry(book,word,'bad','学校',['学校'],{language,questionType,gradingMode,roundId:'one',event:event(0,false)});
  const key=wrongEntryKey(word,language,questionType),cleaned=sanitizeWrongBook(JSON.parse(JSON.stringify(book)));
  assert.equal(cleaned[key].question_type,questionType);assert.equal(cleaned[key].grading_mode,gradingMode);
  assert.equal(Object.keys(filterWrongBookByLanguage(cleaned,language)).length,1);
  assert.equal(Object.keys(filterWrongBookByLanguage(cleaned,language==='english'?'japanese':'english')).length,0);
  const right=questionType==='dictation'?evaluateDictation(word,language==='english'?'apple':'学校 / がっこう',{language,readings:{学校:'がっこう'}}):evaluateLocalMeaning(word,'学校',cleaned[key],{language,gradingMode});
  assert.equal(right.correct,true);
}
const variants={};for(const questionType of ['meaning','dictation'])updateWrongEntry(variants,'apple','bad','苹果',[],{language:'english',questionType});
assert.equal(Object.keys(sanitizeWrongBook(variants)).length,2);
check('English/Japanese × meaning/dictation × three grading modes preserve independent question types');
const legacy=sanitizeWrongBook({apple:{wrong_count:99,language:'english',correct_answer:'苹果'}}).apple;
assert.equal(legacy.review.events.length,0);assert.equal(wrongReviewView(legacy).score,0);assert.equal(wrongReviewView(legacy).correct,0);
assert.equal(orderWrongReview({}).feedback,'empty');
const scheduled=info([event(0)]);assert.equal(orderWrongReview({apple:scheduled},{now:Date.UTC(2026,0,1)}).feedback,'none_due');
assert.equal(orderWrongReview({apple:info(events.slice(0,5))},{now:Date.UTC(2026,0,27)}).feedback,'all_mastered');
assert.deepEqual(orderWrongReview({apple:legacy,book:{...legacy,word:'book',wrong_count:1}},{scope:'current'}).entries.map(e=>e.key),['apple','book']);
assert.equal(orderWrongReview({apple:legacy,book:{...legacy,word:'book'}},{recent:['apple']}).entries[0].key,'book');
assert.deepEqual(orderWrongReview({apple:legacy}),orderWrongReview({apple:legacy}));
check('legacy counts never fabricate successes; empty, all-mastered, none-due and repetition avoidance are explicit');
const practice=readFileSync(new URL('../../js/language/practice.js',import.meta.url),'utf8');
const review=readFileSync(new URL('../../js/language/review.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
assert.ok(!html.includes('id="masterySection"'));assert.ok(!html.includes('id="masteryAnswerForm"'));
for(const id of ['reviewBtn','reviewHistoryBtn','answerForm'])assert.ok(html.includes(`id="${id}"`));
const removeStart=practice.indexOf('async function removeReviewedWord(');
const removeEnd=practice.indexOf('function questionFeedbackFromResult(',removeStart);
assert.ok(removeStart>=0&&removeEnd>removeStart,'Must inspect the real review completion path');
assert.ok(!practice.slice(removeStart,removeEnd).includes('delete '));
check('single original answer form and both review entrances survive; correct-answer deletion is retired');
const malformed=sanitizeWrongBook({apple:{wrong_count:7,language:'english',review:{events:'legacy-unknown'}}}).apple;
assert.equal(malformed.wrong_count,7);assert.deepEqual(malformed.review.events,[]);
const fixedNow=Date.now(),singleLegacy=info([],1);assert.ok(wrongReviewView({...singleLegacy,rejudge_result:'correct'},fixedNow).priority<wrongReviewView(singleLegacy,fixedNow).priority);
check('unknown review metadata retains original wrong records and corrected legacy errors do not remain full-priority mistakes');
const start=review.indexOf('function adjustActiveRoundAfterRejudge('),end=review.indexOf('async function evaluateWrongRejudgeAnswer(',start);
const active={roundActive:true,roundId:'active-round',words:['apple','banana'],reviewKeys:[],reviewAnswers:{0:{event:{id:'original',correct:false},feedback:{correct:false}}},index:1,roundSkipped:0,score:0,
  pendingAdvance:{roundId:'active-round',questionIndex:1,feedback:{correct:false}}};
const isolated=vm.createContext({state:active,sanitizeQuestionFeedback,wrongEntryKey,updateStats(){},saveProjectRuntime(){}});
assert.ok(start>=0&&end>start,'Must execute the actual rejudge correction');
vm.runInContext(review.slice(start,end),isolated);
assert.equal(vm.runInContext("adjustActiveRoundAfterRejudge('apple',{round_id:'active-round',question_type:'meaning',language:'english',correct_answer:'苹果'},{gloss:'苹果',accepted:[]})",isolated),true);
assert.equal(active.score,1);assert.equal(active.pendingAdvance.feedback.correct,false);assert.equal(active.reviewAnswers[0].feedback.correct,true);assert.equal(active.reviewAnswers[0].event.correct,false);
assert.equal(vm.runInContext("adjustActiveRoundAfterRejudge('apple',{round_id:'other-profile-round'},{})",isolated),false);
check('rejudging a preceding word corrects its saved feedback without changing the current word or rewriting the original event');
const legacyDictation=sanitizeWrongBook({apple:{language:'english',question_type:'dictation',wrong_count:2,correct_answer:'apple'}});
assert.ok(legacyDictation.apple,'Existing dictation storage and Task11 keys must not move');
updateWrongEntry(legacyDictation,'apple','wrong','苹果',[],{language:'english',questionType:'meaning'});
assert.equal(Object.keys(legacyDictation).length,2);assert.equal(legacyDictation.apple.question_type,'dictation');
assert.equal(Object.values(legacyDictation).find(item=>item.question_type==='meaning').correct_answer,'苹果');
const importedVariants=mergeWrongBooks({apple:{language:'english',question_type:'dictation',wrong_count:2,correct_answer:'apple'}},{apple:{language:'english',question_type:'meaning',wrong_count:1,correct_answer:'苹果'}});
assert.equal(Object.keys(importedVariants).length,2);
const oldJapanese=sanitizeWrongBook({学校:{language:'japanese',question_type:'dictation',wrong_count:2,correct_answer:'学校 / がっこう'}});
assert.ok(oldJapanese.学校);assert.equal(oldJapanese.学校.rubric.reading,'がっこう');assert.equal(oldJapanese.学校.review.events.length,0);
check('legacy sync IDs survive; typed variants coexist and saved Japanese dictation readings migrate without fabricated events');
const originalAttempt={...event(0,false),attempt_id:'same-logical-question'},alias={...originalAttempt,id:crypto.randomUUID()},fix={...event(1,true,'correction'),corrects:alias.id,corrects_attempt_id:originalAttempt.attempt_id};
assert.equal(replayWrongReview([originalAttempt,alias]).attempts,1);assert.equal(replayWrongReview([fix,alias,originalAttempt]).incorrect,0);
check('duplicate-window IDs count one logical attempt; a correction excludes all aliases regardless of delivery order');

const unsafeTimes=['+275760-09-13T00:00:00.000Z','-271821-04-20T00:00:00.000Z','+010000-01-01T00:00:00.000Z',0,'not-a-date'];
for(const at of unsafeTimes)for(const correct of [true,false]){
  const imported=info([event(0),{id:'untrusted-time',at,correct,kind:'answer'}]);
  assert.doesNotThrow(()=>orderWrongReview({apple:imported},{now:Date.UTC(2026,0,2)}));
  assert.deepEqual(replayWrongReview(imported.review.events),replayWrongReview([event(0)]),'Unsupported timestamps must not supply local mastery evidence');
}
check('imported extreme or non-string timestamps cannot crash review ordering or add evidence');
for(const at of unsafeTimes)assert.throws(()=>reduceWrongReview(initialWrongReview(),{at,correct:true,kind:'answer'}),/错题复习事件无效/);
const offsetState=reduceWrongReview(initialWrongReview(),{at:'2026-01-02T00:10:00+09:00',correct:true,kind:'answer'});
assert.equal(offsetState.last_effective_at,'2026-01-01T15:10:00.000Z');assert.deepEqual(offsetState.days,['2026-01-01']);
check('direct reducer rejects unsafe dates explicitly and normalizes offsets to the UTC evidence day');
const midnightEvents=[
  {id:'midnight-first',at:'2026-01-01T23:55:00.000Z',correct:true,kind:'answer'},
  {id:'midnight-wrong',at:'2026-01-01T23:56:00.000Z',correct:false,kind:'answer'},
  {id:'midnight-too-soon',at:'2026-01-02T00:06:00.000Z',correct:true,kind:'answer'},
];
assert.equal(replayWrongReview(midnightEvents).effective,1,'Crossing midnight must retain the twenty-minute cooldown');
midnightEvents.push({id:'midnight-eligible',at:'2026-01-02T00:15:00.000Z',correct:true,kind:'answer'});
let midnight=replayWrongReview(midnightEvents);assert.equal(midnight.effective,2);assert.equal(midnight.streak,1);
midnightEvents.push({id:'midnight-wrong-again',at:'2026-01-02T00:16:00.000Z',correct:false,kind:'answer'},
  {id:'midnight-daily-cap',at:'2026-01-02T00:40:00.000Z',correct:true,kind:'answer'});
midnight=replayWrongReview(midnightEvents);assert.equal(midnight.effective,2);assert.equal(midnight.streak,0);assert.equal(midnight.mastered,false);
check('UTC day changes preserve cooldown and one-effective-answer-per-day after repeated errors');
console.log(`Wrong-review engine: ${groups} groups passed`);
