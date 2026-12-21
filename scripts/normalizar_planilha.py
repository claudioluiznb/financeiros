import sys,xlrd,csv,re
b=xlrd.open_workbook(sys.argv[1]); out=csv.writer(open(sys.argv[2],'w',newline='',encoding='utf-8'))
out.writerow(['ano','mes','bloco','tipo','item','valor','nota'])
stats={}
for sh in b.sheets():
    m=re.match(r'Planilha (?:Pessoal )?(\d{4})$',sh.name.strip())
    if not m: continue
    ano=int(m.group(1)); pessoal_only='Pessoal' in sh.name
    bloco='PF' if pessoal_only else 'PJ'; tipo='Receita'; n=0
    MESES=['JANEIRO','FEVEREIRO','MARÇO','ABRIL','MAIO','JUNHO','JULHO','AGOSTO','SETEMBRO','OUTUBRO','NOVEMBRO','DEZEMBRO']
    colmes={}
    for c in range(1,sh.ncols):
        h=str(sh.cell_value(0,c)).strip().upper()
        for i,mn in enumerate(MESES):
            if h and mn.startswith(h[:5]): colmes[c]=i+1
    for r in range(sh.nrows):
        lab=str(sh.cell_value(r,0)).strip()
        if not lab or lab=='ITENS': continue
        l=lab.lower()
        if 'receita empresa' in l: bloco,tipo='PJ','Receita'; continue
        if 'despesas empresa' in l: bloco,tipo='PJ','Despesa'; continue
        if 'receita pessoal' in l: bloco,tipo='PF','Receita'; continue
        if l.startswith('receitas') and len(l)<12: tipo='Receita'; continue
        if l.startswith('despesas') and len(l)<12: tipo='Despesa'; continue
        if l.startswith('total') or l.startswith('saldo'): continue
        for c,mes in colmes.items():
            v=sh.cell_value(r,c)
            if isinstance(v,float) and v!=0:
                nota=str(sh.cell_value(r,max(colmes)+1)).strip() if sh.ncols>max(colmes)+1 else ''
                out.writerow([ano,mes,bloco,tipo,lab,round(v,2),nota]); n+=1
    stats[ano]=n
print(stats, sum(stats.values()))
