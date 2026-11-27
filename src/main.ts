// 진입점. spec C(app-shell)의 첫 작업이 이 파일을 실제 앱으로 바꾼다.
const root = document.getElementById('app');
if (root) root.textContent = 'Still Kiroween — scaffold ready. Run the app-shell spec.';
