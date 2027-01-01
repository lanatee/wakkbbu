# 왁뿌볼 부수기

왁스 공을 눌러 깨고, 비누에 칼집을 내어 썰고, 모래를 파내는 3D 웹 게임입니다.

## 실행

빌드 과정이 없는 정적 페이지입니다. 소리 파일을 불러와야 하므로 로컬 서버로 여세요.

```
python3 -m http.server 8000
```

브라우저에서 http://localhost:8000 을 엽니다. three.js와 글꼴은 CDN에서 받아 오므로 인터넷 연결이 필요합니다.

## 구성

| 파일 | 내용 |
|---|---|
| `index.html` | 화면, 왁뿌볼 모드, 모드 전환 |
| `js/shapes.js` | 왁뿌볼 모양을 매번 새로 만드는 생성기 |
| `js/real.js` | 실제 방의 조명, 나무 책상, 장갑 낀 손 |
| `js/soap.js` | 비누 자르기 |
| `js/cut.js` | 모래 자르기 |
| `js/asmr.js` | 소리 재생 |
| `snd/asmr.mp3` | CC0 녹음으로 만든 소리 모음 |
| `img/` | 방 조명 사진(Poly Haven, CC0), 나무 사진(ambientCG WoodFloor041, CC0) |
