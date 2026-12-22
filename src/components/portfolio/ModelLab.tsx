'use client';
import {useEffect,useState} from 'react';
import {Pause,Play,RotateCcw} from 'lucide-react';
import {boundary,initialWeights,loss,predict,stepModel,type Point,type Weights} from './cat-model';
import {Meme} from './LessonCat';

const lessons=[
  {title:'Nap or zoomies?',axes:['Energy','Room noise'],names:['Nap','Zoomies'],hint:'A sleepy cat in a quiet room usually naps. Can you spot the pattern?'},
  {title:'Box or ball?',axes:['Playfulness','Box size'],names:['Box','Ball'],hint:'A larger box tempts even a playful kitten. Look for the line between the two toys.'},
] as const;
const samples:Point[]=[
  [9,14],[18,43],[38,27],[20,67],[43,12],[32,51],[55,19],[9,82],[45,45],[60,32],
  [91,82],[74,48],[58,83],[87,21],[65,65],[54,59],[38,76],[91,44],[70,36],[29,89],
].map(([x,y],i)=>({x,y,label:i<10?0:1}));
const epochs=60;
const rates=[.025,.14,.65];
const labelColor=['#286da4','#c45f22'];
type Run={weights:Weights;curve:number[]};
function begin(points:Point[]):Run{return {weights:initialWeights,curve:[loss(initialWeights,points)]}}
function advance(run:Run,points:Point[],rate:number){
  if(run.curve.length>epochs)return run;
  const weights=stepModel(run.weights,points,rate);
  return {weights,curve:[...run.curve,loss(weights,points)]};
}

export function ModelLab(){
  const [task,setTask]=useState(0);
  const [noisy,setNoisy]=useState(false);
  const [speed,setSpeed]=useState(1);
  const lesson=lessons[task];
  return <div className="lesson model-lab">
    <div className="training-options">
      <label>Predict<select value={task} onChange={e=>setTask(+e.target.value)}>{lessons.map((l,i)=><option key={l.title} value={i}>{l.title}</option>)}</select></label>
      <label>Training data<select value={Number(noisy)} onChange={e=>setNoisy(e.target.value==='1')}><option value="0">Clean labels</option><option value="1">4 mixed-up labels</option></select></label>
      <label>Learning rate<select value={speed} onChange={e=>setSpeed(+e.target.value)}>{rates.map((r,i)=><option key={r} value={i}>{['Small','Medium','Large'][i]} · {r}</option>)}</select></label>
    </div>
    <Training key={task+'-'+noisy+'-'+speed} task={task} noisy={noisy} rate={rates[speed]} lesson={lesson}/>
  </div>;
}

type Lesson=typeof lessons[number];
function Training({task,noisy,rate,lesson}:{task:number;noisy:boolean;rate:number;lesson:Lesson}){
  const [points]=useState<Point[]>(()=>samples.map(({x,y,label},i)=>({
    x,y:task?100-y:y,label:noisy&&[0,3,10,13].includes(i)?(label?0:1):label
  })));
  const [run,setRun]=useState(()=>begin(points));
  const [playing,setPlaying]=useState(false);
  const [x,setX]=useState(76),[y,setY]=useState(60);
  const [testing,setTesting]=useState(false);
  const epoch=run.curve.length-1,done=epoch===epochs;
  const {weights,curve}=run;
  const prob=predict(weights,x,y);
  const correct=points.filter(p=>Number(predict(weights,p.x,p.y)>=.5)===p.label).length;
  useEffect(()=>{
    if(!playing||done)return;
    const timer=setInterval(()=>setRun(old=>advance(old,points,rate)),120);
    return ()=>clearInterval(timer);
  },[playing,done,points,rate]);
  function reset(){
    setPlaying(false);setRun(begin(points));setTesting(false);
  }
  const prediction=prob>=.5?1:0;
  const line=testing&&epoch?
    `I’d pick ${lesson.names[prediction].toLowerCase()} at ${Math.round(100*Math.max(prob,1-prob))}%. Move the dot across the line to change my mind.`:
    done?(noisy?'Four labels got swapped. Compare the loss with clean data. Even a clever cat learns from bad examples.':
    'Graduation day! Try a new cat with the sliders. Training accuracy only measures the examples I’ve seen.'):
    !epoch?'Each dot is a cat. '+lesson.hint+' Press Train.':
    'Each epoch uses all 20 cats to adjust the line. A lower loss means smaller prediction errors.';
  return <>
    <div className="training-view">
      <section className="training-plot">
        <div className="plot-title"><h2>Learn the pattern</h2>
          <span className="plot-key"><b>● {lesson.names[0]}</b><b>▲ {lesson.names[1]}</b></span>
        </div>
        <div className="scatter">
          <span>{lesson.axes[1]} ↑</span>
          <svg viewBox="0 0 200 100" role="img" aria-label={'Training data for '+lesson.title+'. The dashed line separates predictions. The ring is your test cat.'}>
            {Array.from({length:10},(_,j)=><g key={j}>
              {Array.from({length:20},(_,i)=>{
                const p=predict(weights,i*5+2.5,95-j*10);
                return <rect key={i} x={i*10} y={j*10} width="10.1" height="10.1" fill={labelColor[Number(p>=.5)]} opacity={Math.abs(p-.5)*.32}/>;
              })}
            </g>)}
            <path d="M40 0V100M80 0V100M120 0V100M160 0V100M0 20H200M0 40H200M0 60H200M0 80H200" stroke="#285374" opacity=".16" strokeWidth=".6"/>
            {epoch>0&&<polyline points={boundary(weights)} fill="none" stroke="#162f45" strokeWidth="1.3" strokeDasharray="4 2"/>}
            {points.map((p,i)=><g key={i} transform={`translate(${2*p.x} ${100-p.y})`} fill={labelColor[p.label]} stroke="#fff" strokeWidth=".8">
              <title>{lesson.names[p.label]} · {p.x}, {p.y}</title>
              {p.label?<path d="M0 -4L4 3H-4Z"/>:<circle r="3.5"/>}
            </g>)}
            <circle cx={x*2} cy={100-y} r="5" stroke="#172f44" strokeWidth="1.6" fill="#ffdc70" fillOpacity=".6"/>
          </svg>
          <small>{lesson.axes[0]} →</small>
        </div>
        <div className="training-play">
          <button className="lesson-btn main" onClick={()=>{
            setTesting(false);
            if(done){reset();setPlaying(true)}else setPlaying(!playing);
          }}>{playing&&!done?<Pause/>:<Play/>}{done?'Retrain':playing?'Pause':epoch?'Resume':'Train'}</button>
          <button className="lesson-btn" onClick={reset}><RotateCcw/>Reset</button>
          <span>Epoch {epoch}/{epochs}</span>
        </div>
      </section>
      <section className="model-monitor">
        <div className="model-coach">
          <Meme mood={done?(noisy?'stare':'dancing-cat'):epoch?'watch':'handshake'}/>
          <p>{line}</p>
        </div>
        <div className="model-stats"><span>Loss <b>{curve[epoch].toFixed(3)}</b></span><span>Accuracy <b>{epoch?Math.round(correct/points.length*100)+'%':'—'}</b></span></div>
        <svg viewBox="0 0 240 50" role="img" aria-label="Loss per epoch. Lower is better.">
          <path d="M0 48H240M0 24H240M0 1H240" stroke="#c3d3de" strokeDasharray="4 3"/>
          <polyline fill="none" stroke="#227768" strokeWidth="2.5" points={curve.map((n,i)=>`${i*4},${48-62*n}`).join(' ')}/>
          <circle cx={epoch*4} cy={48-62*curve[epoch]} r="3" fill="#227768"/>
        </svg>
        <h2>Test a new cat</h2>
        {lesson.axes.map((axis,i)=><label key={axis}>{axis} <b>{i?y:x}</b>
          <input type="range" min="5" max="95" value={i?y:x} onChange={e=>{(i?setY:setX)(+e.target.value);setTesting(true)}}/>
        </label>)}
        <output>{!epoch?'Train to see a prediction':Math.round(prob*100)===50?'Too close to call':lesson.names[prediction]+' · '+Math.round(Math.max(prob,1-prob)*100)+'%'}</output>
      </section>
    </div>
    <p className="lesson-note">Logistic regression · Fictional cat data · Changing a setting starts a fresh run. A larger learning rate takes bigger steps.</p>
  </>;
}
