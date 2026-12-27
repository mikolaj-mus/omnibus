# 🧠 Omnibus

Quiz wiedzy ogólnej po polsku. Graj solo albo ze znajomymi (2–8 osób).

## Zasady

1. Gra ma 10 rund. Najpierw widzisz tylko kategorię.
2. Wyceniasz pytanie od 1 do 10 punktów. Każdej wartości użyjesz tylko raz.
3. Dobra odpowiedź daje postawione punkty, zła daje zero. Maksimum to 55.

Kategorie wybierasz na stronie startowej, przed grą solo albo w pokoju. Bez wyboru gra losuje ze wszystkich pytań, a z wyborem tylko z zaznaczonych kategorii.

Po każdej odpowiedzi zobaczysz krótkie wyjaśnienie lub ciekawostkę. Na każdy ruch jest 20 sekund. W grze solo limit można wyłączyć. Gdy nie zdążysz postawić, gra użyje najniższej wolnej wartości.

Klawiatura: `1`–`9` i `0` (dziesięć) wybierają stawkę, `A`–`D` lub `1`–`4` odpowiedź.

## Gra ze znajomymi

Gospodarz tworzy pokój i wysyła link albo kod. Przeglądarki łączą się bezpośrednio (WebRTC, biblioteka PeerJS), a publiczny serwer PeerJS pomaga im się odnaleźć.

- Karta gospodarza musi być otwarta przez całą grę. Jej zamknięcie lub odświeżenie kończy pokój.
- Gość może odświeżyć stronę i wróci na swoje miejsce.
- Niektóre sieci firmowe i szkolne blokują takie połączenia.
- Grę prowadzi przeglądarka gospodarza, więc technicznie mógłby on podejrzeć odpowiedzi.

## Uruchomienie

Wymagany Node.js 22 lub nowszy.

```sh
npm install
npm run dev      # wersja robocza
npm test         # testy
npm run build    # gotowa gra w dist/index.html
```

`dist/index.html` to jeden plik, który działa też po dwukrotnym kliknięciu. Wtedy zamiast linku podaje się znajomym kod pokoju.

## Publikacja na GitHubie

1. Wyślij projekt do repozytorium, na gałąź `main`.
2. W **Settings → Pages** ustaw **Source: GitHub Actions**. Od tej pory każda zmiana na `main` publikuje grę pod stałym adresem.
3. Wydanie z plikiem zip powstaje po wysłaniu tagu: `git tag v1.0.0 && git push origin v1.0.0`.

## Pytania

Tłumaczenia są w `translations/`, a wyjaśnienia pokazywane po odpowiedzi w `explanations/`, po jednym w wierszu. Pytania spoza Open Trivia Database (głównie o Harrym Potterze i światach fantasy) są w `own/`. Kategorie o numerach od 35 to światy fantasy, z pytaniami z różnych kategorii źródłowych. Usunięte pytania o anime i mandze leżą w `usuniete/` i nie trafiają do gry. Po zmianach:

```sh
npm run questions:build
npm run questions:check
```

`npm run questions:fetch` pobiera od nowa angielską bazę (kilkanaście minut, bo API ma limit zapytań).

## Licencja pytań

Pytania pochodzą z [Open Trivia Database](https://opentdb.com). Zostały wybrane, przetłumaczone na polski, a część odpowiedzi zmieniono. Pytania z `own/` napisano na potrzeby tej gry. Pliki w `data-source/`, `translations/`, `explanations/`, `own/`, `usuniete/` i `src/data/` są dostępne na licencji [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pl).
