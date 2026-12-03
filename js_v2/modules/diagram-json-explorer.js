// A diagram node supplies JSON examples, field explanations and optional source links.
function el(tag, text) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    return element;
}

export function jsonExplorer(container, node, fieldNotes = {}) {
    const panel = el('section');
    panel.className = 'diagram-json-explorer';
    const title = el('h3', node.label);
    const select = el('select');
    const label = el('label', 'Inspect a definition');
    for (const [index, example] of node.jsonExamples.entries()) {
        const option = el('option', example.title);
        option.value = String(index);
        select.append(option);
    }
    label.append(select);
    const body = el('div');
    panel.append(title, el('p',node.semanticRole?.definition), el('p',node.operationDefinition?.definition));
    if (node.jsonExamples.length > 1) panel.append(label);
    panel.append(body);
    function render() {
        const example = node.jsonExamples[Number(select.value)];
        const path = el('code', example.path);
        path.className = 'json-path';
        const columns = el('div');
        columns.className = 'json-columns';
        const fields = el('div');
        fields.className = 'json-fields';
        const explanation = el('p');
        explanation.setAttribute('aria-live','polite');
        const pre = el('pre');
        const code = el('code');
        pre.append(code);
        const detail = el('div');
        detail.append(explanation, pre);
        function addField(name, value, meaning, active) {
            const button = el('button',name);
            button.type = 'button';
            button.setAttribute('aria-pressed',String(active));
            function show() {
                for (const other of fields.children) other.setAttribute('aria-pressed',String(other === button));
                explanation.textContent = meaning;
                code.textContent = JSON.stringify(value,null,2);
            }
            button.onclick = show;
            fields.append(button);
            if (active) show();
        }
        const initial = Object.hasOwn(example.value,example.initialField) ? example.initialField : null;
        addField('Whole object',example.value,example.description,initial === null);
        for (const [key,value] of Object.entries(example.value)) {
            addField(key,value,Object.hasOwn(fieldNotes,key) ? fieldNotes[key] : key,key === initial);
        }
        columns.append(fields,detail);
        const foot = el('footer');
        if (example.occurrenceCount) foot.append(el('small',example.occurrenceCount+' occurrence'+(example.occurrenceCount===1?'':'s')+' in this stage'));
        for (const [text,href] of example.links || []) {
            if (!/^https?:\/\//i.test(href)) continue;
            const link = el('a',text); link.href=href; link.target='_blank'; link.rel='noopener noreferrer'; foot.append(link);
        }
        body.replaceChildren(path,columns,foot);
    }
    select.onchange = render;
    render();
    container.replaceChildren(panel);
}
