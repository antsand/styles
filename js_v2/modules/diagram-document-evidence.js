// A saved OCR result and its source image share page-pixel coordinates.
export function documentEvidence(drawing, sample) {
    const section = document.createElement('section');
    section.className = 'document-evidence';
    const el = (tag, text) => {
        const element = document.createElement(tag);
        if (text !== undefined) element.textContent = text;
        return element;
    };
    const svg = (tag, attrs) => {
        const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [key,value] of Object.entries(attrs)) element.setAttribute(key, value);
        return element;
    };
    const image = '/diagram-assets/examples/document-evidence/' + encodeURIComponent(sample.image);
    const title = el('h2', sample.title);
    const note = el('p', sample.source);
    const layout = el('div'); layout.className = 'evidence-layout';
    const page = svg('svg', {viewBox:'0 0 '+sample.width+' '+sample.height, role:'group','aria-label':'Source page. Select an outlined OCR region.'});
    const pixels = () => svg('image', {href:image,width:sample.width,height:sample.height});
    page.append(pixels());
    const leader = svg('path',{class:'evidence-leader',fill:'none','aria-hidden':'true','pointer-events':'none'});
    const anchor = svg('circle',{r:5,class:'evidence-anchor','aria-hidden':'true','pointer-events':'none'});
    page.append(leader,anchor);
    const inspector = el('div'); inspector.className = 'evidence-inspector';
    const menu = el('label','Inspect region ');
    const select = el('select');
    for (const [i, field] of sample.fields.entries()) select.add(new Option(field.label,String(i)));
    menu.append(select);
    const crop = svg('svg',{role:'img','aria-label':'Magnified source pixels',class:'evidence-crop'});
    crop.append(pixels());
    const output = el('output'); output.className='evidence-value';
    const meta = el('p');
    const limit = el('label','Review threshold ');
    const threshold = el('input');
    Object.assign(threshold,{type:'range',min:'0',max:'1',step:'0.01',value:'0.95'});
    const thresholdValue = el('span');limit.append(threshold,thresholdValue);
    const review = el('output');
    const actions = el('div'), play = el('button','Play scan');
    play.type='button'; actions.append(play);
    let timer;
    function stop() {clearTimeout(timer);timer=undefined;play.textContent='Play scan';}
    const boxes = sample.fields.map((field,i)=>{
        const [x1,y1,x2,y2]=field.bbox;
        const box=svg('rect',{x:x1,y:y1,width:x2-x1,height:y2-y1,role:'button',tabindex:0,'aria-label':field.label});
        box.onclick=()=>{stop();show(i);};
        box.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();box.onclick();}};
        page.append(box);return box;
    });
    function showReview(){
        const field=sample.fields[select.selectedIndex];
        if (!Number.isFinite(field.confidence)) {
            review.hidden = true;
            return;
        }
        review.hidden = false;
        const flagged=field.confidence<Number(threshold.value);
        thresholdValue.textContent=Number(threshold.value).toFixed(2);
        review.textContent='Confidence '+field.confidence.toFixed(3)+' · '+(flagged?'Review':'Meets threshold');
        review.dataset.review=String(flagged);
    }
    function show(i){
        select.selectedIndex=i;
        const field=sample.fields[i], [x1,y1,x2,y2]=field.bbox;
        for (const [j,box] of boxes.entries()) box.setAttribute('aria-pressed',String(i===j));
        const cy = (y1+y2)/2;
        leader.setAttribute('d', 'M'+x2+' '+cy+' H'+(sample.width-14));
        anchor.setAttribute('cx',x2);anchor.setAttribute('cy',cy);
        crop.setAttribute('viewBox',[x1-4,y1-4,x2-x1+8,y2-y1+8].join(' '));
        output.textContent=field.text;
        meta.textContent='Top left ('+x1+', '+y1+') → bottom right ('+x2+', '+y2+') · '+(x2-x1)+' × '+(y2-y1)+' px';
        showReview();
    }
    play.onclick=()=>{
        if(timer!==undefined){stop();return;}
        let i=select.selectedIndex;
        if(i===boxes.length-1)i=0;
        const step=()=>{
            show(i++);
            if(i===boxes.length){stop();return;}
            timer=setTimeout(step,2300);play.textContent='Pause scan';
        };
        step();
    };
    const reviewControls = sample.fields.some(field=>Number.isFinite(field.confidence)) ? [limit,review] : [];
    threshold.oninput=showReview;
    select.onchange=()=>{stop();show(select.selectedIndex);};
    inspector.append(menu,crop,el('small','Recognized text'),output,meta,...reviewControls,actions);
    layout.append(page,inspector);
    section.append(title,note,layout,el('p','Coordinates start at the top left of the '+sample.width+' × '+sample.pageHeight+' px page. '+(sample.height < sample.pageHeight ? 'This view shows its top '+sample.height+' rows. ' : '')+sample.readingNote));
    drawing.after(section);show(0);
    return ()=>{stop();section.remove();};
}
