// The English of an example form: english('past', 'he/she', 'eat') → 'he/she ate'.
const VERBS = {
  speak: ['speaks', 'spoke', 'spoken', 'speaking'], eat: ['eats', 'ate', 'eaten', 'eating'], live: ['lives', 'lived', 'lived', 'living'],
  write: ['writes', 'wrote', 'written', 'writing'], work: ['works', 'worked', 'worked', 'working'], make: ['makes', 'made', 'made', 'making'],
  do: ['does', 'did', 'done', 'doing'], read: ['reads', 'read', 'read', 'reading'], see: ['sees', 'saw', 'seen', 'seeing'],
  go: ['goes', 'went', 'gone', 'going'], drink: ['drinks', 'drank', 'drunk', 'drinking'], sleep: ['sleeps', 'slept', 'slept', 'sleeping'],
  buy: ['buys', 'bought', 'bought', 'buying'], play: ['plays', 'played', 'played', 'playing'], learn: ['learns', 'learned', 'learned', 'learning'],
  finish: ['finishes', 'finished', 'finished', 'finishing'], sell: ['sells', 'sold', 'sold', 'selling'], love: ['loves', 'loved', 'loved', 'loving'],
  call: ['calls', 'called', 'called', 'calling'], say: ['says', 'said', 'said', 'saying'], know: ['knows', 'knew', 'known', 'knowing'],
  'go out': ['goes out', 'went out', 'gone out', 'going out'], open: ['opens', 'opened', 'opened', 'opening'], study: ['studies', 'studied', 'studied', 'studying'],
  'have done': ['does', 'did', 'done', 'doing'], hear: ['hears', 'heard', 'heard', 'hearing'], wait: ['waits', 'waited', 'waited', 'waiting'], run: ['runs', 'ran', 'run', 'running']
}
const THIRD = /^(he|she|it|he\/she)\b/
/** The subject and its verb, a note after the subject kept last: "you speak (to a woman)". */
export function english(kind, subject, verb) {
  const [third, past, participle, ing] = VERBS[verb] || [`${verb}s`, `${verb}ed`, `${verb}ed`, `${verb}ing`]
  const [, who, note] = subject.match(/^(.*?)( \(.*\))?$/)
  const is3 = THIRD.test(who)
  const was = is3 || who === 'I' ? 'was' : 'were'
  const have = is3 ? 'has' : 'have'
  const said = {
    present: `${who} ${is3 ? third : verb}`, past: `${who} ${past}`, imperfect: `${who} ${was} ${ing}`, future: `${who} will ${verb}`,
    conditional: `${who} would ${verb}`, perfect: `${who} ${have} ${participle}`, pluperfect: `${who} had ${participle}`,
    subjunctive: `that ${who} ${is3 ? third : verb}`, 'past-subjunctive': `if ${who} ${past}`, imperative: `${verb}!`, infinitive: `to ${verb}`, passive: `is ${participle}`,
    participle, gerund: ing, negative: `${who} ${is3 ? 'doesn’t' : 'don’t'} ${verb}`, want: `${who} ${is3 ? 'wants' : 'want'} to ${verb}`, can: `${who} can ${verb}`, lets: `let’s ${verb}`, polite: `${who} ${is3 ? third : verb}`, please: `please ${verb}`
  }[kind]
  if (!said) throw new Error(`no English for ${kind}`)
  return `${said}${note || ''}`
}
