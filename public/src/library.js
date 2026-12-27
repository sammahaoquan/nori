
// Stable topic ids are also used by the Supabase seed. Each generator returns
// a prompt, an exact numeric answer and a worked calculation.
const maths = [
 ['Percentage increase','Number','increase|growth|markup','Multiply the original amount by 1 plus the rate divided by 100.',(a,b)=>[`Increase ${20*a} by ${5*b}%.`,a*(20+b),`Add ${a*b} to ${20*a}.`]],
 ['Percentage decrease','Number','decrease|discount|sale price','Subtract the discount from the original amount.',(a,b)=>[`Decrease ${20*a} by ${5*b}%.`,a*(20-b),`Subtract ${a*b} from ${20*a}.`]],
 ['Fractions of amounts','Number','fraction|numerator|denominator','Divide by the denominator, then multiply by the numerator.',(a,b)=>[`What is ${b-1}/${b} of ${a*b}?`,a*(b-1),`${a*b} ÷ ${b} × ${b-1}`]],
 ['Ratio sharing','Number','ratio|proportion','Divide by the total number of parts to find the value of one part.',(a,b)=>[`Share ${a*(b+1)} in the ratio 1 : ${b}. What is the larger share?`,a*b,`${a*(b+1)} ÷ ${b+1} × ${b}`]],
 ['Simple interest','Number','simple interest','Multiply the original amount by the annual rate and the number of years.',(a,b)=>[`How many pounds of simple interest does £${100*a} earn at ${b}% per year for 2 years?`,2*a*b,`${100*a} × ${b}/100 × 2`]],
 ['Linear equations','Algebra','linear equation|solve for x|solving equations','Undo addition or subtraction first, then divide both sides by the coefficient of x.',(a,b)=>[`Solve ${b}x + ${b+1} = ${a*b+b+1}.`,a,`Subtract ${b+1} to get ${b}x = ${a*b}. Divide by ${b}.`]],
 ['Expanding brackets','Algebra','expand|bracket|distributive','Multiply every term inside the brackets by the outside factor.',(a,b)=>[`After expanding ${b}(${a}x + 3), what is the coefficient of x?`,a*b,`The expression expands to ${a*b}x + ${3*b}.`]],
 ['Substitution','Algebra','substitut|evaluate','Replace each variable with its value before doing the arithmetic.',(a,b)=>[`For x = ${b}, find ${a}x + 4.`,a*b+4,`${a} × ${b} + 4`]],
 ['Arithmetic sequences','Algebra','sequence|nth term','Find the common difference and add it to the last term.',(a,b)=>[`Find the next term of ${a}, ${a+b}, ${a+2*b}, …`,a+3*b,`The common difference is ${b}. Add it to ${a+2*b}.`]],
 ['Straight-line graphs','Graphs','straight line|gradient|intercept','In y = mx + c, multiply x by the gradient m and add the intercept c.',(a,b)=>[`On y = ${b}x − 3, find y when x = ${a}.`,a*b-3,`${b} × ${a} − 3`]],
 ['Angles in a triangle','Geometry','triangle angles|angles in a triangle|interior angle','The interior angles of a triangle add to 180°.',(a,b)=>[`Two angles in a triangle are ${a}° and ${b*6}°. Find the third angle in degrees.`,180-a-b*6,`180 − ${a} − ${b*6}`]],
 ['Rectangle area','Geometry','rectangle|rectangular area','Multiply the length by the width. Write the area in square units.',(a,b)=>[`Find the area in cm² of a ${a} cm by ${b} cm rectangle.`,a*b,`${a} × ${b}`]],
 ['Triangle area','Geometry','area of a triangle|triangle area','Multiply the base by the perpendicular height, then halve the result.',(a,b)=>[`A triangle has base ${a*2} cm and perpendicular height ${b} cm. Find its area in cm².`,a*b,`${a*2} × ${b} ÷ 2`]],
 ['Circle circumference','Geometry','circumference|diameter|radius','Multiply the diameter by π. The diameter is twice the radius.',(a,b)=>[`A circle has radius ${a} cm. Its circumference is kπ cm. Find k.`,2*a,`2 × ${a}`]],
 ['Volume of cuboids','Geometry','volume|cuboid','Multiply length, width and height, using the same units throughout.',(a,b)=>[`A cuboid measures ${a} by ${b} by 3 cm. Find its volume in cm³.`,a*b*3,`${a} × ${b} × 3`]],
 ['Mean','Statistics','mean|average','Add every value and divide the sum by the number of values.',(a,b)=>[`Find the mean of ${a}, ${a+b}, ${a+2*b}.`,a+b,`(${a} + ${a+b} + ${a+2*b}) ÷ 3`]],
 ['Range','Statistics','range|spread of data','Subtract the smallest value from the largest value.',(a,b)=>[`Find the range of ${a+b}, ${a}, ${a+2*b}, ${a+1}.`,2*b,`${a+2*b} − ${a}`]],
 ['Probability','Probability','probability|random|likelihood','The probabilities of an event and its complement add to 100%.',(a,b)=>[`The probability of rain is ${a}%. What percentage chance is there of no rain?`,100-a,`100 − ${a}`]],
 ['Speed and distance','Measures','speed|distance|velocity','Multiply speed by time to find distance. Check the units first.',(a,b)=>[`A cyclist travels at ${a} km/h for ${b} hours. How far in km?`,a*b,`${a} × ${b}`]],
 ['Negative numbers','Number','negative|integer','Subtracting a negative number is the same as adding its positive opposite.',(a,b)=>[`Calculate −${a} − (−${b}).`,b-a,`−${a} + ${b}`]]
].map(([title,chapter,match,hint,make],id)=>({title,chapter,match,hint,make,id}))
const topics=maths.map(t=>t.title)
const tiers=['Foundation','Higher','Not sure'], levels=['Easier','Standard','Harder']
const modes=['Quiz','Flashcards','Worked lesson']
function exercise(topic,level,n){
 const t=maths[topic],i=n%100
 const a=topic===17?(i+level*17)%100:topic===13?i+1+level*10:[2,8,22][level]+Math.floor(i/10)
 const b=2+i%10
 const [q,answer,solution]=t.make(a,b)
 return {q,answer,why:solution+` Answer: ${answer}.`,hint:t.hint,id:`${topic}.${level}.${i}`}
}
function detectTopic(text){
 const normalized=text.toLowerCase().replace(/[-\s]+/g,' ')
 const match=maths.find(t=>normalized.includes(t.title.toLowerCase().replaceAll('-',' ')))||
   maths.find(t=>new RegExp('\\b('+t.match+')','i').test(normalized))
 return match?.id
}
function freshItem(topic,level,format,inSet=[]){
 const seen=new Set(student.sets.flatMap(x=>x.items.map(q=>q.q)))
 const avoid=new Set(inSet.map(q=>q.q))
 const start=Math.floor(Math.random()*100)
 let item
 for(let k=0;k<100;k++){
  const i=(start+k*37)%100
  const v=exercise(topic,level,i)
  if(avoid.has(v.q))continue
  item=v
  if(!seen.has(v.q))break
 }
 if(!item)return null
 if(!format&&inSet.length%2===0){
  const x=item.answer,d=1+level
  item.options=[x,x+d,x-d,x+3*d]
  for(let k=3;k>0;k--){const j=Math.floor(Math.random()*(k+1));[item.options[j],item.options[k]]=[item.options[k],item.options[j]]}
 }
 item.level=level
 return item
}

