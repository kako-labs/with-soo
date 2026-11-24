// 시안 map.css 를 그대로 옮긴 문자열 (:root → :host). 지도는 shadow DOM 안에 그려서
// styles.css 와 서로 섞이지 않게 한다 (시안 map-component.js 와 같은 방식).
// src/styles/map.css 에서 만들어 낸 것 — 고칠 때는 그 파일과 같이 맞출 것.

export const mapBaseCss = ":host{font-family:'DM Sans',sans-serif;color:#292534;background:#f8f7fa;--purple:#7453ac;--purple-light:#efe9f7;--muted:#797282;--line:#e9e6ee;--kitchen:#b67a31;--outside:#3f8a76;--self:#8761b1;font-synthesis:none}*{box-sizing:border-box}body{margin:0}button,input{font:inherit}button,a{-webkit-tap-highlight-color:transparent;touch-action:manipulation}button{cursor:pointer;border:0;background:none;color:inherit;min-height:44px}a{color:inherit;text-decoration:none}button:focus-visible,a:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:3px solid #a88acb;outline-offset:4px}img{display:block;object-fit:cover}button:disabled{cursor:default;opacity:.4}[hidden]{display:none!important}.skip{position:fixed;top:-100px;background:white;padding:15px;z-index:100}.skip:focus{top:0}\n.top{height:66px;background:#fff;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 42px;gap:20px}.brand{display:flex;align-items:center;gap:5px;font-size:25px;letter-spacing:-1.3px}.brand svg{width:29px;height:29px;color:var(--purple);margin-right:7px}.top nav{display:flex;gap:34px;height:100%;font-size:14px;color:#817989}.top nav a{display:flex;align-items:center;position:relative;padding-inline:4px}.top nav .active{color:var(--purple);font-weight:700}.top nav .active:after{content:'';position:absolute;bottom:0;left:0;right:0;height:3px;border-radius:3px 3px 0 0;background:var(--purple)}.profile{display:flex;gap:9px;align-items:center;font-size:13px}.profile>span:first-child{background:#ede8db;color:#857453;display:grid;place-items:center;width:31px;height:31px;border-radius:50%;font-size:13px}.profile strong{font-weight:500}.profile-label{font-size:9px;letter-spacing:1.1px;color:#9d94a6;margin-left:8px}main{max-width:1680px;padding:26px 42px 15px;margin:auto}.page-heading{display:flex;justify-content:space-between;align-items:center;gap:25px;margin-bottom:24px}.eyebrow{font-size:10px;letter-spacing:1.6px;font-weight:700;color:#91809f}.page-heading h1{font-size:35px;letter-spacing:-1.5px;font-weight:500;margin:6px 0 7px;line-height:1.2}.title-dot{color:#a189be}.page-heading p{color:var(--muted);font-size:14px;margin:0;line-height:1.6}.month-summary{display:flex;align-items:center;gap:30px}.month-summary>div{display:flex;align-items:center;gap:10px;border-right:1px solid #e2dce8;padding-right:29px}.month-summary>div:last-child{border:0;padding:0}.month-summary strong{font-size:32px;font-weight:500;letter-spacing:-1.2px}.month-summary span{font-size:12px;color:#8a7f95;max-width:57px;line-height:1.4}.month-summary .reply-stat strong{color:var(--purple)}\n.map-card{border:1px solid #e6e1ec;border-radius:19px;background:#fff;box-shadow:0 7px 30px #3f305106;overflow:hidden}.toolbar{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:13px 20px;border-bottom:1px solid #f0edf4}.filters{display:flex;gap:6px;align-items:center}.filters button{display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 13px;border-radius:8px;min-height:37px;color:#847a8d;font-size:13px;border:1px solid transparent;transition:background .15s}.filters button[aria-pressed=true]{background:var(--purple-light);color:#704d9d;border-color:#e4d9ef;font-weight:600}.filters button>span{font-size:10px;min-width:20px;height:19px;background:#dfd1ef;color:#76519a;display:grid;place-items:center;border-radius:5px;margin-left:3px}.color-dot{width:6px;height:6px;border-radius:50%}.kitchen{background:var(--kitchen)}.outside{background:var(--outside)}.self{background:var(--self)}.view-switch{display:flex;gap:3px;border:1px solid var(--line);padding:3px;border-radius:8px;flex-shrink:0}.view-switch button{display:flex;align-items:center;gap:6px;padding:6px 10px;font-size:12px;min-height:30px;border-radius:5px;color:#9b8ea6}.view-switch button[aria-pressed=true]{background:#f2edf7;color:var(--purple);font-weight:600}.view-switch svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}\n.map-viewport{overflow:auto;overscroll-behavior-x:contain;overscroll-behavior-y:auto;scrollbar-width:thin;scrollbar-color:#d9cee5 transparent}.map-scene{position:relative;width:100%;min-width:1000px;height:clamp(480px,calc(100dvh - 320px),650px);background-color:#fff;background-image:radial-gradient(#dad3e54d .7px,transparent .7px);background-size:17px 17px;isolation:isolate}.week-grid{position:absolute;inset:0 3% 0 18%;display:grid;grid-template-columns:repeat(4,1fr);z-index:-1}.week-grid>div{border-left:1px dashed #e7e0ed;padding:19px 16px 0;font-size:10px;font-weight:700;letter-spacing:1.3px;color:#a498ae}.week-grid span{display:block;letter-spacing:0;font-size:11px;font-weight:400;color:#b5a8bf;margin-top:6px}.lane{position:absolute;left:0;right:0;pointer-events:none;z-index:-1}.lane span{position:absolute;left:27px;top:50%;font-size:9px;letter-spacing:1.4px;font-weight:700;width:110px;line-height:1.6;transform:translateY(-50%)}.lane-kitchen{top:11%;height:47%;background:linear-gradient(90deg,#f8f1e5a6,#fcfaf700 75%)}.lane-kitchen span{color:#ab8b5c}.lane-outside{top:58%;height:19%;background:linear-gradient(90deg,#edf4f0a8,#fff0 75%);border-top:1px solid #f4f3f0}.lane-outside span{color:#739787}.lane-self{top:77%;bottom:0;background:linear-gradient(90deg,#f2edf7a8,#fff0 75%);border-top:1px solid #f3f0f6}.lane-self span{color:#a38bb5}#connections{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}#connections path{fill:none;stroke-width:1.7;vector-effect:non-scaling-stroke;stroke-linecap:round;transition:opacity .2s}.line-kitchen{stroke:#cfac77}.line-outside{stroke:#85b4a3}.line-self{stroke:#b59bcc}#connections .origin{stroke-width:1;opacity:.35;stroke-dasharray:3 5}#connections .dim{opacity:.07}\n.moment-node{position:absolute;transform:translate(-50%,-50%);width:50px;height:50px;min-height:0;padding:0;border-radius:50%;z-index:2;background:white;box-shadow:0 0 0 5px #fff,0 5px 15px #412b5b14;border:2px solid var(--node-color);transition:opacity .2s,box-shadow .2s}.moment-node:hover,.moment-node:focus-visible{z-index:5;box-shadow:0 0 0 6px #ece4f5,0 5px 20px #412b5b22}.moment-node.is-active{z-index:4;box-shadow:0 0 0 6px #e9ddf5,0 5px 20px #412b5b22}.moment-node.dim{opacity:.16}.node-photo{width:100%;height:100%;border-radius:50%;padding:3px;background:white;overflow:hidden;display:block}.node-photo img{width:100%;height:100%;border-radius:50%}.node-caption{position:absolute;top:60px;left:50%;transform:translateX(-50%);width:126px;text-align:center;pointer-events:none}.node-caption strong{font-size:12px;line-height:1.35;font-weight:600;display:block;color:#4e4458}.node-caption small{font-size:10px;color:#a08da9;margin-top:4px;display:block}.attempt-number{position:absolute;top:-7px;right:-7px;width:21px;height:21px;background:#fff;border:1px solid #e7ddee;border-radius:50%;display:grid;place-items:center;font-size:10px;color:#8c749e}.soo-pin{position:absolute;width:23px;height:23px;border:3px solid white;border-radius:50%;right:-11px;bottom:-5px;background:#9b7cb4;box-shadow:0 1px 4px #5b44761c}.soo-pin img{width:100%;height:100%;border-radius:50%;object-position:25% center}.paper-node{height:100%;width:100%;display:grid;place-items:center;background:#f3e9ed;color:#9e6d8e;border-radius:50%;font-size:21px}.root-dot{position:absolute;width:8px;height:8px;border-radius:50%;background:var(--node-color);transform:translate(-50%,-50%);box-shadow:0 0 0 4px #fff}.thread-tag{position:absolute;font-size:9px;letter-spacing:.2px;background:#fffdf7;border:1px solid #e9ddc7;border-radius:20px;padding:5px 9px;color:#ad8f60;transform:translate(-50%,-50%);pointer-events:none;z-index:1;white-space:nowrap}.thread-tag.outside-tag{color:#6b9787;background:#f8fcf9;border-color:#dce8df}.thread-tag i{font-style:normal;margin-right:4px}\n.map-legend{padding:13px 24px;border-top:1px solid #f0edf4;display:flex;justify-content:space-between;align-items:center;gap:15px}.map-legend>div{display:flex;gap:23px;align-items:center;flex-wrap:wrap}.map-legend span{display:flex;align-items:center;gap:7px;font-size:11px;color:#8c7f98}.legend-photo{width:12px;height:12px;border:1.5px solid #9c7cbb;border-radius:50%;display:inline-block}.legend-line{width:22px;height:1px;background:#bd9a6d}.map-legend img{width:16px;height:16px;border-radius:50%;object-position:25% center}.map-tip{color:#aa9bb4!important;font-size:10px!important}.time-bar{background:#faf8fc;border-top:1px solid #ece6f2;padding:13px 21px;display:flex;align-items:center;gap:15px}.time-bar button{color:#735396;display:flex;align-items:center;gap:7px;font-size:12px;min-height:35px;white-space:nowrap;margin-right:10px}.time-bar svg{width:16px;height:16px;fill:currentColor;stroke:currentColor;stroke-linejoin:round}.range-date{font-size:10px;color:#a18bad;white-space:nowrap}.time-bar input{flex:1;min-width:50px;accent-color:#9f82bd;height:4px;cursor:pointer}.time-bar output{font-size:11px;color:#8b739c;min-width:88px;text-align:right;border-left:1px solid #e7dfee;padding-left:15px;margin-left:4px}.reflection{display:flex;align-items:center;gap:18px;padding:23px 7px 19px}.reflection-art{position:relative;width:56px;height:54px;flex-shrink:0}.reflection-art>span{font-size:45px;color:#ccbadd;position:absolute;left:5px;top:-4px}.reflection-art>i{width:6px;height:6px;border-radius:50%;background:#d6c49f;position:absolute;right:0;top:3px}.reflection-art>i:nth-child(3){top:40px;right:4px;width:4px;height:4px;background:#aac7ba}.reflection-art>i:nth-child(4){top:29px;left:-2px;right:auto;width:4px;height:4px;background:#aa91bf}.reflection .eyebrow{font-size:9px;letter-spacing:1.3px}.reflection p{font-size:13px;color:#8e7e98;line-height:1.7;margin:6px 0 0}.reflection p strong{font-weight:500;color:#62506f}.reflection button{margin-left:auto;display:flex;align-items:center;gap:24px;padding:12px 17px;background:white;border:1px solid #e0d6e9;border-radius:9px;font-size:12px;color:var(--purple)}.reflection button span{font-size:20px;font-weight:400}footer{display:flex;align-items:center;gap:12px;border-top:1px solid var(--line);font-size:10px;color:#a499ac;padding:15px 4px;line-height:1.6}.sample-mark{font-size:8px;letter-spacing:1px;border:1px solid #e5deed;border-radius:4px;padding:3px 5px;white-space:nowrap}footer a{margin-left:auto;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}.mobile-hint{display:none}\n#moments-list{display:grid;grid-template-columns:repeat(3,1fr);gap:15px;padding:25px;min-height:360px}.list-moment{text-align:left;border:1px solid var(--line);border-radius:12px;overflow:hidden;padding:0;background:white;transition:box-shadow .2s}.list-moment:hover{box-shadow:0 5px 20px #53406312}.list-moment>img,.list-paper{width:100%;height:130px;background:#eee5f3}.list-paper{display:grid;place-items:center;font-family:'DM Serif Display',serif;font-size:24px;color:#9a76b4}.list-moment>div{padding:14px}.list-moment small{color:#a28caf;font-size:10px;letter-spacing:.6px}.list-moment strong{font-size:14px;line-height:1.45;font-weight:500;display:block;margin:8px 0}.list-moment p{font-size:12px;color:#94819f;margin:0;line-height:1.5}.empty,#map-empty{padding:40px;text-align:center;color:#9986a5;font-size:16px;line-height:1.7}#map-empty{position:absolute;inset:40% 10% auto 23%;background:#fffc;border-radius:12px;z-index:6}\ndialog{border:0;padding:0;position:fixed;inset:0 0 0 auto;margin:0;width:min(430px,100%);max-width:100%;height:100dvh;max-height:100dvh;background:#fff;color:#3c3147;box-shadow:-10px 0 60px #3b28551a;overflow:auto}dialog::backdrop{background:#2c203a44;backdrop-filter:blur(3px)}.detail-head{display:flex;justify-content:space-between;align-items:center;padding:20px 25px;border-bottom:1px solid var(--line);position:sticky;top:0;background:#fff;z-index:4}.detail-head span{font-size:11px;color:#9675ae;letter-spacing:1px}.close{width:38px;height:38px;min-height:38px;border-radius:50%;font-size:25px;background:#f5f0f8;color:#8a6ca0}.detail-body{padding:25px}.detail-date{font-size:11px;letter-spacing:1.1px;color:#b394c1}.detail-body h2{font-size:29px;line-height:1.2;letter-spacing:-.8px;font-weight:500;margin:11px 0 17px}.detail-photo{width:100%;height:180px;border-radius:12px}.detail-body>.detail-paper{height:160px;background:#f7f0f7;display:grid;place-items:center;font-family:'DM Serif Display',serif;font-size:25px;color:#9a76ad;border-radius:12px;padding:20px;text-align:center}.detail-note{font-size:16px;color:#83718e;line-height:1.7;margin:17px 0}.soo-reply{background:#f5eef9;padding:18px;border-radius:11px;margin-top:22px}.soo-reply>div{display:flex;align-items:center;gap:9px;font-size:13px;color:#9974b0}.soo-reply img{height:28px;width:28px;border-radius:50%;object-position:25% center}.soo-reply blockquote{font-size:21px;font-family:'DM Serif Display',serif;line-height:1.5;margin:14px 0;color:#8b65a4}.soo-reply small{font-size:10px;line-height:1.6;color:#a18caf}.thread-heading{font-size:10px;letter-spacing:1.2px;color:#ac95b8;margin:28px 0 13px}.thread-step{display:flex;align-items:center;gap:12px;position:relative;width:100%;text-align:left;padding:11px 10px;min-height:65px;border-radius:8px;margin:3px 0}.thread-step.is-selected{background:#f4eef8}.thread-step>span:first-child{width:32px;height:32px;border:1px solid #d7c9e3;border-radius:50%;display:grid;place-items:center;flex-shrink:0;font-size:12px;color:#a189b2;background:white}.thread-step strong{font-size:13px;line-height:1.4;display:block;font-weight:500}.thread-step small{font-size:11px;color:#ad96ba;display:block;margin-top:3px}.detail-action{display:flex;align-items:center;justify-content:center;padding:14px 17px;color:white;background:var(--purple);border-radius:9px;font-size:14px;width:100%;margin-top:24px;gap:10px}.detail-disclosure{font-size:11px;line-height:1.7;color:#b29cbf;margin:15px 0 0}.retry-heading{font-family:'DM Serif Display',serif;color:var(--purple);font-size:34px!important}.retry-notice{border-top:1px solid var(--line);padding-top:20px;font-size:14px;line-height:1.7;color:#a38caf}\n@media(min-width:1600px){main{padding-inline:50px}.moment-node{width:59px;height:59px}.node-caption{top:68px}.node-caption strong{font-size:14px}.node-caption small{font-size:11px}.lane span{font-size:11px}.week-grid>div{font-size:12px}.week-grid span{font-size:12px}.thread-tag{font-size:11px}.map-legend span{font-size:12px}.page-heading p{font-size:16px}}\n@media(max-width:1100px){main{padding-inline:24px}.top{padding-inline:24px}.month-summary{gap:20px}.month-summary>div{padding-right:20px}.profile-label{display:none}.page-heading h1{font-size:32px}.map-tip{display:none!important}.map-scene{min-width:960px}.toolbar{padding-inline:15px}}\n@media(max-width:700px){.top{height:62px;padding:0 18px}.brand{font-size:24px}.brand svg{width:26px;height:26px}.top nav{gap:18px;font-size:12px}.top nav a:first-child{display:none}.profile strong{display:none}.profile>span:first-child{width:29px;height:29px}.page-heading{display:block;margin-bottom:20px}.page-heading h1{font-size:31px}.page-heading p{font-size:14px;line-height:1.6;max-width:310px}.eyebrow{font-size:9px}main{padding:24px 14px 12px}.month-summary{gap:0;margin-top:23px;background:#fff;border:1px solid var(--line);padding:16px 10px;border-radius:11px;justify-content:space-around}.month-summary>div{flex:1;padding-right:12px;gap:7px;justify-content:center}.month-summary strong{font-size:27px}.month-summary span{font-size:11px}.month-summary>div:last-child{padding-left:10px}.toolbar{display:block;padding:10px}.filters{gap:1px;justify-content:space-between}.filters button{padding:9px 7px;font-size:12px;gap:5px;min-height:40px}.filters button>span{display:none}.view-switch{margin-top:10px;border:0;padding:0;border-top:1px solid #eee8f4;border-radius:0;padding-top:9px}.view-switch button{flex:1;justify-content:center;min-height:37px;font-size:13px}.map-card{border-radius:14px}.map-scene{min-width:920px;height:570px}.moment-node{width:54px;height:54px}.node-caption{top:63px}.node-caption strong{font-size:13px}.node-caption small{font-size:11px}.lane span{left:18px;width:100px;font-size:10px}.week-grid>div{font-size:11px;padding-left:13px}.week-grid span{font-size:11px}.mobile-hint{display:block;font-size:11px;line-height:1.6;color:#a58bb5;padding:9px 14px;border-top:1px solid #eee7f3;margin:0;background:#fcfafd}.map-legend{padding:13px;display:block}.map-legend>div{gap:10px 16px}.map-legend span{font-size:11px}.time-bar{gap:10px;flex-wrap:wrap;padding:13px}.time-bar button{font-size:12px;flex-basis:calc(100% - 115px);order:0;justify-content:flex-start;margin:0}.time-bar output{order:1;min-width:100px;margin-left:auto;padding:0;border:0;font-size:12px}.range-date{order:2;font-size:11px}.time-bar input{order:2;flex:1}.reflection{gap:12px;padding:22px 4px;flex-wrap:wrap}.reflection-art{width:38px;height:44px}.reflection-art>span{font-size:35px;left:0}.reflection-art i{display:none}.reflection p{font-size:13px}.reflection .eyebrow{font-size:8px}.reflection button{margin-left:50px;font-size:13px;padding:11px 14px}footer{font-size:11px;flex-wrap:wrap;gap:9px}.sample-mark{font-size:8px}footer>span:nth-child(2){flex-basis:calc(100% - 115px)}footer a{margin-left:0}#moments-list{grid-template-columns:1fr;padding:14px;gap:13px}.list-moment{display:flex;align-items:center;padding:10px;gap:12px}.list-moment>img,.list-paper{width:76px;height:76px;border-radius:8px;flex-shrink:0}.list-paper{font-size:16px}.list-moment>div{padding:0}.list-moment small{font-size:11px}.list-moment strong{font-size:14px;margin:5px 0}.list-moment p{font-size:12px}.detail-head{padding:15px 22px}.detail-body{padding:22px}.detail-body h2{font-size:29px}.detail-photo{height:200px}}\n.map-scene{height:clamp(410px,calc(100dvh - 300px),610px)}\n.node-caption{top:50%;left:66px;transform:translateY(-50%);width:142px;text-align:left;background:linear-gradient(90deg,#fffffff5 85%,#fff0);padding:4px;border-radius:5px}.node-caption strong{font-size:14px;color:#51405e}.node-caption small{font-size:11px;color:#8b7898}.moment-node[data-moment=\"chicken-23\"] .node-caption,.moment-node[data-moment=\"morning-26\"] .node-caption{left:auto;right:66px;text-align:right;background:linear-gradient(270deg,#fffffff5 85%,#fff0)}.thread-tag{display:none}.week-grid>div{color:#8b7998}.week-grid span{color:#a08eae}.map-legend span{font-size:12px;color:#84718f}.map-tip{font-size:11px!important}.page-heading p{font-size:16px}.filters button{font-size:14px}.lane span{font-size:10px;color:#8b7558}.lane-outside span{color:#5f8b79}.lane-self span{color:#886d9f}\n@media(max-width:700px){.map-scene{min-width:800px;height:500px}#map-view{display:flex;flex-direction:column}.mobile-hint{order:-1;border-top:0;border-bottom:1px solid #eee7f3;padding:10px 13px}.node-caption{left:63px;width:140px}.moment-node[data-moment=\"chicken-23\"] .node-caption,.moment-node[data-moment=\"morning-26\"] .node-caption{right:63px}.page-heading p{font-size:14px}.filters button{font-size:12px}}\n@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}\n\n/* A photo album you can follow: the images carry the overview. */\n.page-heading>.page-heading p{display:none}.page-heading>div:first-child>.eyebrow,.page-heading>div:first-child>p{display:none}.page-heading{margin-bottom:20px}.page-heading h1{margin:0;font-size:34px}.map-scene{height:clamp(460px,calc(100dvh - 260px),620px)}\n.moment-node{width:108px;height:84px;border:1px solid #fff;border-radius:16px;box-shadow:0 0 0 4px #fff,0 7px 19px #4935571c;transform:translate(-50%,-50%);--tilt:0deg}.moment-node:hover,.moment-node:focus-visible,.moment-node.is-active{box-shadow:0 0 0 4px #e1d2ef,0 10px 24px #49355729;z-index:5}.node-photo{padding:0;border-radius:15px;background:#f3ebf6}.node-photo>img{border-radius:15px;filter:saturate(.87)}.moment-node .node-caption{display:none!important}.moment-node .attempt-number{width:24px;height:24px;top:-9px;right:-9px;font-size:11px;border:3px solid white;background:var(--node-color);color:#fff;box-shadow:0 2px 6px #4935570d}.soo-pin{width:30px;height:30px;right:-10px;bottom:-9px;border:4px solid white}.paper-node{border-radius:15px;background:linear-gradient(135deg,#eee4f4,#f4e9e8);width:100%;height:100%}.paper-node svg{width:80px;height:70px;filter:drop-shadow(0 3px 3px #76617c17)}.week-grid span{display:none}.week-grid>div{font-size:11px;letter-spacing:1.4px;padding-top:18px}.lane span{font-size:10px;letter-spacing:1.1px}.map-legend img{width:22px;height:22px}.legend-photo{width:17px;height:13px;border-radius:4px}.map-tip{font-size:12px!important}\n.moment-node[data-moment=\"chicken-3\"] .node-photo>img{object-position:50% 20%}.moment-node[data-moment=\"chicken-12\"] .node-photo>img{object-position:50% 55%}.moment-node[data-moment=\"chicken-23\"] .node-photo>img{object-position:50% 85%}.moment-node[data-moment=\"walk-17\"] .node-photo>img{object-position:80% 70%}.thread-step .thread-thumb{position:relative;width:48px;height:42px;border-radius:8px;padding:0;border:0;background:#f3eaf6;color:#b092c0}.thread-thumb img{width:100%;height:100%;border-radius:8px}.thread-thumb i{position:absolute;right:-4px;bottom:-4px;background:white;border:1px solid #e4d9ec;border-radius:50%;width:17px;height:17px;display:grid;place-items:center;font-size:9px;font-style:normal}.detail-photo{height:240px}.thread-step{gap:16px}\n@media(min-width:1600px){.moment-node{width:126px;height:96px}.paper-node svg{width:93px;height:80px}.map-scene{min-height:520px}.week-grid>div{font-size:12px}}\n.map-scene{min-height:530px}.lane-kitchen{height:52%}.lane-outside{top:63%;height:19.5%}.lane-self{top:82.5%}\n@media(max-width:700px){.page-heading h1{font-size:30px}.moment-node{width:94px;height:75px}.map-scene{min-width:880px;height:600px}.paper-node svg{width:75px;height:64px}.month-summary{margin-top:17px}.map-legend>div{gap:20px}.mobile-hint{font-size:12px}.detail-photo{height:220px}.moment-node .attempt-number{width:23px;height:23px}.soo-pin{width:29px;height:29px}}\n";

/** 앱 안(My story 「My map」 탭)에 넣을 때만 덧붙이는 규칙 — 시안 map-component.js 끝부분 */
export const mapEmbeddedCss = ":host{display:block;background:transparent}\nmain{padding:0;max-width:none}\n.reflection,footer{display:none}\n.page-heading{padding:8px 2px 0}\n.map-card{box-shadow:none}\n@media(min-width:1600px){.moment-node{width:108px;height:84px}}\n";


export const recordedMapCss = `
.map-month-label {
  color: #6d557f;
  font-size: 12px;
  font-weight: 700;
}
.map-month-picker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.map-month-picker select {
  min-height: 36px;
  padding: 0 8px;
  border: 1px solid #ddd1e9;
  border-radius: 8px;
  background: #fff;
  color: #533966;
  font: inherit;
}
.map-scene[data-recorded] {
  --recorded-map-min-width: 1000px;
  width: calc(100% + var(--recorded-map-expansion));
  min-width: calc(var(--recorded-map-min-width) + var(--recorded-map-expansion));
  height: var(--recorded-map-height);
  min-height: 0;
}
.map-scene[data-recorded] .moment-node {
  width: min(108px, 9.1%);
}
.map-scene[data-recorded] .week-grid > div {
  padding-inline: 6px;
  white-space: nowrap;
}
.map-scene[data-recorded] .lane {
  bottom: auto;
}
.map-scene .week-grid > div {
  text-transform: uppercase;
}
.recorded-date {
  position: absolute;
  top: calc(100% + 7px);
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 6px;
  border-radius: 99px;
  background: #fff;
  color: #685477;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}
@media (max-width: 700px) {
  .map-month-label { display: inline-block; margin-block: 4px; }
}
.map-row-labels {
  position: absolute;
  z-index: 6;
  inset: 0;
  pointer-events: none;
}
.map-row-label-column {
  position: sticky;
  left: 0;
  width: min(146px, 15%);
  height: 100%;
  background: #fff;
  border-right: 1px solid #ebe4ef;
}
.map-row-label-group {
  position: absolute;
  width: 100%;
  border-top: 1px solid #ece6ee;
  background: #faf7fc;
}
.map-row-label-group[data-category="kitchen"] { background: #fcf8f0; }
.map-row-label-group[data-category="outside"] { background: #f3f8f4; }
.map-row-category, .map-row-title {
  position: absolute;
  inset-inline: 12px;
}
.map-row-category {
  top: 16px;
  color: #756481;
  font-size: 9px;
  font-weight: 750;
  line-height: 1.15;
  letter-spacing: .05em;
  text-transform: uppercase;
}
.map-row-title {
  transform: translateY(-50%);
  color: #4d4159;
  font-size: 12px;
  font-weight: 650;
  line-height: 1.3;
  overflow-wrap: anywhere;
}
.map-scene[data-recorded] .moment-node[data-day-count] {
  box-shadow: 0 0 0 3px #fff, 4px -4px 0 3px #e7dbed, 0 7px 19px #4935571c;
}
.map-day-count {
  position: absolute;
  left: 4px;
  bottom: 4px;
  padding: 2px 5px;
  border-radius: 99px;
  background: #fff;
  color: #534360;
  font-size: 9px;
  font-weight: 750;
  line-height: 1.2;
}
@media (max-width: 700px) {
  .map-scene[data-recorded] { --recorded-map-min-width: 880px; }
  .map-row-label-column { width: 104px; }
  .map-row-category, .map-row-title { inset-inline: 8px; }
  .map-row-title { font-size: 11px; }
}
.map-standalone-divider {
  position: absolute;
  inset-inline: 0;
  height: 1px;
  border-top: 1px dashed #b4a4bd55;
}
.map-row-title.map-standalone-label {
  color: #776582;
  font-size: 10px;
  font-weight: 600;
}
.map-scene[data-recorded] .moment-node[data-standalone] {
  width: min(86px, 6.8%);
  height: auto;
  aspect-ratio: 1.25;
  border-radius: 13px;
  box-shadow: 0 0 0 3px #fff, 0 4px 12px #49355718;
}
.map-scene[data-recorded] .moment-node[data-standalone]:is(:hover, :focus-visible, .is-active) {
  box-shadow: 0 0 0 3px #e1d2ef, 0 5px 14px #49355725;
}
.moment-node[data-standalone] .node-photo,
.moment-node[data-standalone] .node-photo img { border-radius: 12px; }
.moment-node[data-standalone] .paper-node svg { max-width: 92%; max-height: 88%; }
.moment-node[data-standalone] .soo-pin {
  right: -6px;
  bottom: -5px;
  width: 22px;
  height: 22px;
  border-width: 3px;
}
.map-standalone-caption {
  position: absolute;
  top: calc(100% + 5px);
  left: 50%;
  display: grid;
  justify-items: center;
  gap: 1px;
  width: calc(100% + 5px);
  transform: translateX(-50%);
  color: #584864;
  text-align: center;
}
.map-standalone-caption strong {
  display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
  font-size: 9px;
  font-weight: 700;
  line-height: 1.2;
}
.map-standalone-caption .recorded-date {
  position: static;
  padding: 1px 4px;
  transform: none;
  font-size: 9px;
}
`;


export const storyMapTheme = `
.page-heading {
  align-items: flex-end;
  margin-bottom: 15px;
}
.page-heading h1 {
  color: #34263e;
  font: 400 clamp(32px, 4.5vw, 48px)/1 "DM Serif Display", Georgia, serif;
  letter-spacing: -.036em;
}
.title-dot { color: #8b69b0; }
.month-summary {
  gap: clamp(10px, 2vw, 23px);
  padding: 9px 13px;
  border: 1px solid #e8deee;
  border-radius: 14px;
  background: linear-gradient(135deg, #fffdf8, #fcf7ff);
}
.month-summary > div {
  gap: 7px;
  padding-right: clamp(10px, 2vw, 23px);
  border-right-color: #eadfec;
}
.month-summary strong {
  color: #573d68;
  font: 400 clamp(22px, 3vw, 30px)/1 "DM Serif Display", Georgia, serif;
}
.month-summary span { color: #675571; }
.map-card {
  border: 1px solid #e2d5e9;
  border-radius: 24px;
  background: #fffdfa;
  box-shadow: 0 10px 29px #55416416;
}
.toolbar {
  gap: 12px;
  border-bottom-color: #e8ddec;
  background: linear-gradient(115deg, #fffbf2, #fbf6fd 78%);
}
.map-month-picker select {
  padding-inline: 10px;
  border-color: #dfd1e8;
  border-radius: 10px;
  background: #fffdff;
}
.filters button { color: #6f5c79; }
.filters button[aria-pressed="true"] {
  border-color: #dfcdeb;
  background: #eee2f5;
  color: #573777;
}
.map-scene[data-recorded] {
  background-color: #fffcf8;
  background-image: radial-gradient(circle, #a68bb830 .55px, transparent .85px);
  background-size: 14px 14px;
}
.lane-kitchen { background: linear-gradient(90deg, #f5e6d4aa, #f9eee35c 59%, #fff4e91f); }
.lane-outside { background: linear-gradient(90deg, #e5eee3ad, #eef6e85c 59%, #edf6e91c); }
.lane-self { background: linear-gradient(90deg, #efe5f7af, #f4edf963 59%, #f6effa20); }
.map-scene .week-grid > div {
  padding-top: 15px;
  border-left-color: #d8cbdf92;
  background: linear-gradient(180deg, #f8effa99, #fcf5f480 61px, transparent 62px);
  color: #735c83;
  font-weight: 750;
  letter-spacing: .075em;
}
.map-row-label-column {
  border-right-color: #e1d5e8;
  background: #fdf7fd;
  box-shadow: 3px 0 8px #56366a07;
}
.map-axis-label {
  position: absolute;
  top: 17px;
  inset-inline: 12px;
  color: #735b86;
  font-size: 9px;
  font-weight: 750;
  letter-spacing: .075em;
  text-transform: uppercase;
}
.map-row-label-group[data-category="kitchen"] { background: #faf2e6; }
.map-row-label-group[data-category="outside"] { background: #edf4eb; }
.map-row-label-group[data-category="self"] { background: #f4edf8; }
.map-row-title { color: #4c3b56; }
.map-row-category { color: #634d70; }
.map-standalone-divider { border-top-color: #b7a6c265; }
.map-scene .retry-line {
  stroke-width: 2;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
}
.map-scene .line-kitchen { stroke: #c39a68; }
.map-scene .line-outside { stroke: #70a28d; }
.map-scene .line-self { stroke: #a992bf; }
.map-scene[data-recorded] .moment-node:not([data-day-count]) {
  border-color: #fffdfa;
  box-shadow: 0 0 0 3px #fffdf8, 0 0 0 4px #e3d7e7, 0 6px 14px #5e486329;
}
.map-scene[data-recorded] .moment-node[data-day-count] {
  box-shadow: 0 0 0 3px #fffdf8, 4px -4px 0 3px #e4d5ed, 0 7px 15px #55356725;
}
.map-scene[data-recorded] .moment-node:is(:hover, :focus-visible, .is-active) {
  box-shadow: 0 0 0 3px #fffdf8, 0 0 0 5px #c4addb, 0 8px 15px #593b7133;
}
.recorded-date {
  background: #fffaf6;
  box-shadow: inset 0 0 0 1px #ebdfec;
  color: #5e466b;
}
.map-legend {
  border-top-color: #eaddec;
  background: linear-gradient(115deg, #fffbf4, #fbf6fd);
}
.map-legend span { color: #6e5a79; }
dialog.story-card { background: #fffdfa; }
.sc-head { background: #faf4fb; color: #604875; }
.sc-date { color: #755786; }
@media (max-width: 700px) {
  .page-heading { margin-bottom: 13px; }
  .month-summary {
    gap: 0;
    margin-top: 11px;
    padding: 9px 6px;
    border-radius: 13px;
  }
  .month-summary > div { padding-right: 7px; }
  .map-card { border-radius: 19px; }
  .toolbar { padding: 8px 10px; }
  .map-axis-label { inset-inline: 8px; }
}
.map-scene[data-recorded] { --map-label-width: 146px; }
.map-scene .map-row-label-column { width: var(--map-label-width); }
.map-scene .week-grid .map-week-label {
  position: sticky;
  left: calc(var(--map-label-width) + 8px);
  display: block;
  width: max-content;
  margin-top: 0;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
}
@media (max-width: 700px) {
  .map-scene[data-recorded] { --map-label-width: 104px; }
}
`;

export const mobileMapCss = `
.mobile-map { display: none; }

@media (max-width: 760px) {
  #map-window { display: none; }
  .mobile-map {
    display: grid;
    gap: 12px;
    padding: 11px;
    background:
      radial-gradient(circle, #a68bb834 .55px, transparent .9px) 2px 2px / 12px 12px,
      #fffaf5;
  }
  .mobile-map-lane {
    --route: #a77347;
    --region: #fbefdf;
    --region-edge: #e9ceb29c;
    display: grid;
    gap: 14px;
    min-width: 0;
    padding: 12px;
    border: 1px solid var(--region-edge);
    border-radius: 16px;
    background: linear-gradient(145deg, var(--region), #ffffffe8);
  }
  .mobile-map-lane[data-category="outside"] {
    --route: #4f8672;
    --region: #e8f2e9;
    --region-edge: #c1dccc;
  }
  .mobile-map-lane[data-category="self"] {
    --route: #8b65a0;
    --region: #f1e7f7;
    --region-edge: #dac6e6;
  }
  .mobile-map-lane h2 {
    display: flex;
    align-items: center;
    gap: 7px;
    margin: 0;
    color: var(--route);
    font-size: 11px;
    font-weight: 800;
    line-height: 1.3;
    letter-spacing: .07em;
    text-transform: uppercase;
  }
  .mobile-map-lane h3 {
    margin: 0 0 7px;
    color: #49394e;
    font-size: 13px;
    font-weight: 720;
    line-height: 1.25;
  }
  .mobile-tries {
    --photo-gap: 12px;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: start;
    gap: 10px var(--photo-gap);
  }
  .mobile-standalone .mobile-tries { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mobile-thread + .mobile-standalone {
    border-top: 1px dashed var(--region-edge);
    padding-top: 12px;
  }
  .mobile-moment {
    position: relative;
    display: grid;
    gap: 4px;
    min-width: 0;
    padding: 0;
    border-radius: 9px;
    color: #5e466b;
    text-align: center;
  }
  .mobile-moment-photo {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 1.15;
    border: 2px solid #fff;
    border-radius: 10px;
    background: #fff9f1;
    box-shadow: 0 0 0 1px var(--region-edge), 0 4px 8px #593e641e;
  }
  .mobile-moment-photo[data-pile] {
    box-shadow: 0 0 0 1px var(--region-edge), 3px -3px 0 0 var(--region-edge), 0 4px 8px #593e641e;
  }
  .mobile-thread .mobile-moment:not(:last-child):not(:nth-child(4n)) .mobile-moment-photo::after {
    position: absolute;
    top: 50%;
    left: calc(100% + 2px);
    width: var(--photo-gap);
    height: 2px;
    background: var(--route);
    opacity: .67;
    pointer-events: none;
    content: "";
  }
  .mobile-moment-photo > :is(img, .paper-node) {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    border-radius: 7px;
    object-fit: cover;
  }
  .mobile-moment-photo .paper-node svg { width: 72%; height: 88%; }
  .mobile-reply-pin {
    position: absolute;
    z-index: 1;
    right: -4px;
    bottom: -3px;
    width: 20px;
    height: 20px;
    overflow: hidden;
    border: 2px solid #fff;
    border-radius: 50%;
    box-shadow: 0 2px 4px #39224c38;
  }
  .mobile-reply-pin img { width: 100%; height: 100%; object-fit: cover; }
  .mobile-pile-count {
    position: absolute;
    bottom: 2px;
    left: 2px;
    min-width: 17px;
    padding: 1px 3px;
    border-radius: 6px;
    background: #fff;
    font-size: 10px;
    font-weight: 750;
  }
  .mobile-moment time { font-size: 11px; font-weight: 750; line-height: 1.35; }
  .mobile-moment > strong {
    color: #534254;
    font-size: 10px;
    font-weight: 650;
    line-height: 1.28;
    overflow-wrap: anywhere;
  }
  .mobile-moment:focus-visible { outline: 2px solid #8058a1; outline-offset: 3px; }
  .mobile-moment[aria-pressed="true"] .mobile-moment-photo {
    outline: 2px solid #9570b5;
    outline-offset: 1px;
  }
  .mobile-map-empty { padding: 18px 9px; color: #654f70; font-size: 13px; }
}
`;
