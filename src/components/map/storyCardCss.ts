// 지도 사진을 눌렀을 때 뜨는 가운데 카드 (11/24). 지도는 흐리게 하지 않고 살짝만 어둡게.
export const storyCardCss = `
dialog.story-card{inset:0;margin:auto;width:min(760px,calc(100% - 32px));height:fit-content;min-height:0;max-height:88dvh;border-radius:20px;box-shadow:0 24px 70px #2b1f3a33;overflow:auto;padding:0}
dialog.story-card::backdrop{background:#2c203a38;backdrop-filter:none}
dialog.story-card[open]{animation:sc-in .2s ease}
@keyframes sc-in{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
.sc-head{display:flex;justify-content:space-between;align-items:center;padding:14px 18px 14px 22px;border-bottom:1px solid var(--line);font-size:12px;color:#8a6fa3;letter-spacing:.3px}
.sc-head span{display:flex;align-items:center;gap:8px}
.sc-main{display:grid;grid-template-columns:1.1fr 1fr;gap:22px;padding:20px 22px}
.sc-photo{width:100%;aspect-ratio:4/3;height:auto;border-radius:14px;object-fit:cover}
.sc-paper{display:grid;place-items:center;background:#f7f0f7;font-family:'DM Serif Display',serif;font-size:24px;color:#9a76ad;padding:20px;text-align:center}
.sc-date{font-size:11px;letter-spacing:1.2px;color:#ad92c2;font-weight:600}
.sc-text h2{font-size:24px;line-height:1.25;letter-spacing:-.5px;font-weight:500;margin:8px 0 10px}
.sc-text p{font-size:14px;line-height:1.7;color:#7f6f8d;margin:0}
.sc-reply{display:flex;gap:10px;margin-top:16px;background:#f5eef9;border-radius:12px;padding:12px}
.sc-reply img{width:30px;height:30px;border-radius:50%;object-position:25% center;flex-shrink:0}
.sc-reply strong{display:block;font-size:11px;color:#9a77b3;letter-spacing:.3px;margin-bottom:3px}
.sc-reply span{font-family:'DM Serif Display',serif;font-size:16px;line-height:1.45;color:#7d5c99}
.sc-journey{display:flex;align-items:center;gap:0;padding:14px 22px 20px;border-top:1px solid var(--line);background:#fbf9fd;overflow-x:auto}
.sc-step-wrap{display:flex;align-items:center}
.sc-step{display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;min-height:0;flex-shrink:0}
.sc-step img,.sc-step-paper,.sc-next>span{width:62px;height:62px;border-radius:12px;object-fit:cover;border:3px solid #fff;box-shadow:0 2px 8px #4935571a;display:grid;place-items:center;background:#f0e8f6;color:#9a76ad;font-size:20px}
.sc-step.is-selected img,.sc-step.is-selected .sc-step-paper{border-color:var(--purple);box-shadow:0 0 0 2px #e6dbf2}
.sc-step small{font-size:10.5px;color:#9b88aa}
.sc-step.is-selected small{color:var(--purple);font-weight:700}
.sc-link{position:relative;width:46px;height:3px;background:#d7c6e8;margin:0 4px 18px;border-radius:2px;flex-shrink:0}
.sc-link.with-soo img{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:24px;height:24px;border-radius:50%;border:2px solid #fff;object-position:25% center;box-shadow:0 1px 4px #0002}
.sc-next>span{background:#fff;border:2px dashed #c4ade0;color:var(--purple);font-size:26px;box-shadow:none}
@media(max-width:700px){
 dialog.story-card{margin:auto 0 0;height:fit-content;width:100%;max-width:100%;max-height:90dvh;border-radius:20px 20px 0 0}
 .sc-main{grid-template-columns:1fr;gap:14px;padding:16px}
 .sc-text h2{font-size:21px}
 .sc-journey{padding:12px 16px 18px}
 .sc-step img,.sc-step-paper,.sc-next>span{width:54px;height:54px}
 .sc-link{width:28px}
}
`;
