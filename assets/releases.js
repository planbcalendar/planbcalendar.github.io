/*
파일명: releases.js
목적: 릴리스 노트(마크다운)를 릴리스노트 쪽의 HTML 로 바꾼다
주요 기능:
  - 브라우저: GitHub 에 더 새로운 내용이 있으면 미리 넣어 둔 글을 바꾼다
  - Node: scripts/deploy/bake-releases.js 가 같은 변환기로 글을 쪽 안에 미리 넣는다
최종 수정: 2027-01-01
*/
(function(){
  // ★ 따옴표까지 막는다. 전에는 &<> 만 막아서, 링크 주소에 따옴표가 들어오면
  //   href 속성이 거기서 끝나고 «그 뒤가 새 속성»이 됐다. 예:
  //     [열기](https://example.invalid/"onmouseover="…)
  //     → <a href="https://example.invalid/" onmouseover="…">
  //   본문은 GitHub 릴리스에서 그대로 받아 오므로, 우리가 안 쓴 글도 들어올 수 있다.
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  // ★ 주소는 http(s) 만 링크로 만든다. 전에는 검사가 없어 javascript: 도 그대로 링크가 됐다.
  //   esc() 를 거친 뒤라 &amp; 같은 것이 섞여 있다 → 원문으로 되돌려 판정한다.
  function linkOk(u){
    var raw=String(u).replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'")
                     .replace(/&lt;/g,'<').replace(/&gt;/g,'>');
    return /^https?:\/\//i.test(raw);
  }
  function inl(s){
    return esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function(_m, text, url){
        // 허용 안 된 주소는 «링크로 만들지 않고» 글자로 남긴다 — 숨기면 무엇이 있었는지 모른다.
        return linkOk(url) ? '<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+text+'</a>'
                           : text+' ('+url+')';
      });
  }
  function md(body){
    var lines=String(body||'').split('\n'),out='',inList=false,inComment=false;
    function cl(){if(inList){out+='</ul>';inList=false;}}
    for(var i=0;i<lines.length;i++){
      var line=lines[i].replace(/\r$/,'');
      // HTML 주석은 «안 보여야» 한다. 이 변환기는 줄 단위라 주석 개념이 없어서,
      //   릴리스 노트 머리의 작성 지침 주석이 그대로 본문에 떠 버렸다(2026-11-10 신고).
      //   GitHub 는 숨기지만 이 페이지는 직접 그리므로 여기서 걸러야 한다.
      if(inComment){ if(line.indexOf('-->')>=0){inComment=false;} continue; }
      if(/^\s*<!--/.test(line)){ if(line.indexOf('-->')<0){inComment=true;} continue; }
      if(/^\s*[-*] /.test(line)){if(!inList){out+='<ul>';inList=true;}out+='<li>'+inl(line.replace(/^\s*[-*] /,''))+'</li>';continue;}
      cl();
      if(/^### /.test(line))out+='<h4>'+inl(line.slice(4))+'</h4>';
      else if(/^## /.test(line))out+='<h3>'+inl(line.slice(3))+'</h3>';
      else if(/^# /.test(line))out+='<h3>'+inl(line.slice(2))+'</h3>';
      else if(/^> /.test(line))out+='<blockquote>'+inl(line.slice(2))+'</blockquote>';
      else if(line.trim()!=='')out+='<p>'+inl(line)+'</p>';
    }
    cl();return out;
  }
  // 릴리스 본문 하나에 한국어와 「# English」 뒤 영어가 함께 있다. 언어에 맞는 쪽만 보여 준다.
  //   영어가 없는 옛 버전은 한국어 그대로 둔다 — 숨기면 이력이 비어 보인다.
  function pick(body,en){
    var p=String(body||'').replace(/\r/g,'').split(/^# English[ \t]*$/m);
    return en&&p[1]?{text:p[1],lang:'en'}:{text:p[0],lang:'ko'};
  }
  function render(rs,en){
    return rs.map(function(x,idx){
      var ver=esc(x.name||x.tag_name||'');
      var day=esc((x.published_at||'').slice(0,10));
      var date='<time datetime="'+day+'">'+day+'</time>';
      var note=pick(x.body,en);
      var body='<div class="body" lang="'+note.lang+'">'+md(note.text)+'</div>';
      // 최신 하나만 펼친다. 다 펼치면 한 화면에 안 들어오고, 보통은
      // 「이번에 뭐가 바뀌었나」를 보러 오지 옛 버전을 읽으러 오지 않는다.
      if(idx===0)return '<article class="rel"><h2>'+ver+' <span class="reltag">'+(en?'Latest':'최신')+'</span></h2>'
        +'<div class="date">'+date+'</div>'+body+'</article>';
      // details 를 쓰는 이유: 접기 상태를 직접 들고 있지 않아도 된다(브라우저가 한다).
      // 키보드·스크린리더도 기본 지원된다.
      return '<details class="rel relfold"><summary><h2>'+ver+'</h2>'
        +'<span class="date">'+date+'</span></summary>'+body+'</details>';
    }).join('\n');
  }
  if(typeof module==='object'&&module.exports){module.exports={render:render};return;}

  // 글은 이미 HTML 안에 있다. 여기서는 «그 뒤에 바뀐 것»만 따라잡는다.
  //   그래서 실패해도 화면에는 미리 넣은 글이 그대로 남는다.
  var box=document.getElementById('rel');
  fetch('https://api.github.com/repos/planbcalendar/planbcalendar.github.io/releases?per_page=100')
    .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
    .then(function(rs){
      if(!rs||!rs.length)return;
      var t=document.createElement('div');t.innerHTML=render(rs,document.documentElement.lang==='en');
      // 같으면 손대지 않는다 — 바꾸면 사용자가 펼쳐 둔 옛 버전이 도로 접힌다.
      if(t.innerHTML.trim()!==box.innerHTML.trim())box.innerHTML=t.innerHTML;
    })
    .catch(function(e){console.warn('릴리스 목록을 새로 확인하지 못했다(미리 넣은 글을 보여 준다)',e);});
})();
