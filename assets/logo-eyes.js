/*
 * 파일명: logo-eyes.js
 * 목적: 첫 화면 큰 로고의 두 눈이 마우스를 따라보게 한다 (index.html · en/index.html 공용)
 * 주요 기능:
 *   - 마우스가 움직이면 그쪽을 본다. 3초 동안 가만히 있으면 원래의 두리번거리기(CSS)로 돌아간다
 *   - 마우스가 없는 기기와 「움직임 줄이기」를 켠 사람에게는 아무것도 하지 않는다
 * 최종 수정: 2026-12-29
 */
(function () {
  var eyes = document.querySelector('.heromark .eyes');
  if (!eyes || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var svg = eyes.ownerSVGElement, calm = matchMedia('(prefers-reduced-motion:reduce)');
  var REST_MS = 3000, BACK_MS = 220; // BACK_MS 는 CSS .eyes.follow 의 transition 시간과 같게
  var mouse = null, frame = 0, rest = 0, back = 0;

  function look() {
    frame = 0;
    var box = svg.getBoundingClientRect();
    if (box.bottom < 0) return; // 로고가 화면 위로 지나갔으면 계산하지 않는다
    // 두 눈의 가운데는 그림(149칸) 안에서 (59, 80) 이다
    var dx = mouse.x - (box.left + box.width * 59 / 149), dy = mouse.y - (box.top + box.height * 80 / 149);
    var far = Math.hypot(dx, dy) + 90; // 가까울수록 조금만 움직여 눈이 튀지 않게 한다
    dx /= far; dy /= far;
    // 테두리·고리·접힌 귀퉁이에 닿지 않는 범위 — 왼쪽 9, 오른쪽 20, 위 13, 아래 8
    eyes.style.transform = 'translate(' + (dx * (dx < 0 ? 9 : 20)).toFixed(1) + 'px,' + (dy * (dy < 0 ? 13 : 8)).toFixed(1) + 'px)';
  }

  function release() {
    eyes.style.transform = 'translate(0,0)'; // 정면으로 돌아온 다음에 넘겨야 눈이 순간 이동하지 않는다
    back = setTimeout(function () {
      eyes.classList.remove('follow');
      eyes.style.transform = '';
      // 시선만 처음부터 다시 시작하면 깜빡임과 박자가 어긋난다
      if (svg.getAnimations) svg.getAnimations({ subtree: true }).forEach(function (a) { a.currentTime = 0; });
    }, BACK_MS);
  }

  addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse' || calm.matches) return;
    mouse = { x: e.clientX, y: e.clientY };
    clearTimeout(rest); clearTimeout(back);
    rest = setTimeout(release, REST_MS);
    eyes.classList.add('follow');
    if (!frame) frame = requestAnimationFrame(look);
  }, { passive: true });
})();
