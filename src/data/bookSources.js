export const BOOK_FILES_MAP = [
    {
        match: /Turczaninowia/i,
        url: 'https://cyberleninka.ru/article/n/zametka-ob-oxytropis-setifera-kom/viewer',
        citation: 'Статья Е. В. Антонюк «Заметка об Oxytropis setifera Kom.» опубликована в ботаническом журнале Turczaninowia (2001, т. 4, вып. 3, с. 35–37).',
    },
    {
        match: /флора сибири/i,
        url: 'http://nskhuman.ru/shipunov/biblbook.php?nbook=12952',
        citation: 'Положий А. В. Oxytropis DC. — Остролодочник // Флора Сибири. Т. 9: Fabaceae (Leguminosae). — Новосибирск: Наука, 1994. — С. 74–151.',
    },
    {
        match: /флора западной сибири|крылов/i,
        url: 'https://herba.msu.ru/shipunov/school/sch-ru.htm',
        citation: 'Крылов П. Н. Флора Западной Сибири. Вып. 7. — Томск: Изд-во Том. ун-та, 1933. — С. 1449–1818.',
    },
    {
        match: /флора ссср|васильченко/i,
        url: 'https://www.phantastike.com/biology/flora_ussr_volume_13/djvu/view/',
        citation: 'Васильченко И. Т., Федченко Б. А. Род 810. Остролодочник — Oxytropis DC. // Флора СССР. Т. 13. — М.; Л.: Изд-во АН СССР, 1948. — С. 1–229.',
    },
    {
        match: /species generis oxytropis|bunge.*1874/i,
        url: 'https://www.biodiversitylibrary.org/item/177686#page/11/mode/1up',
        citation: 'Bunge A. Species generis Oxytropis DC. // Mémoires de l’Académie Impériale des Sciences de St.-Pétersbourg. Sér. 7. — 1874. — T. 22, № 1.',
    },
    {
        match: /astragalogia|candolle.*1802/i,
        url: 'https://www.biodiversitylibrary.org/item/10144#page/2/mode/1up',
        citation: 'Candolle A. P. de. Astragalogia, nempe Astragali, Biserrulae et Oxytropidis... — Parisiis, 1802.',
    },
    {
        match: /gbif.*574850155|flora of china.*oxytropis qinghaiensis/i,
        url: 'https://www.gbif.org/occurrence/search?taxonKey=6TGWH&view=gallery&entity=o_574850155',
        citation: 'GBIF.org — Oxytropis qinghaiensis Y.H.Wu (occurrence 574850155)',
    },
    {
        match: /flora of china.*oxytropis melanocalyx/i,
        url: 'http://www.isenlin.cn/sf_8D197A218A274A8CAD9648AB69EE9BCD_209_A952252C215.html',
        citation: 'Wu, Y. H. & Zhu, X. Y. (2010). Oxytropis melanocalyx Bunge. In: Flora of China, Vol. 10 (Fabaceae), p. 479.',
    },
    {
        match: /info flora.*oxytropis halleri|flora europaea.*oxytropis halleri/i,
        url: 'https://www.infoflora.ch/de/flora/oxytropis-halleri.html',
        citation: 'Tutin, T. G. et al. (1968). Oxytropis halleri Bunge ex W.D.J.Koch. In: Flora Europaea, Vol. 2, p. 125 / Info Flora.',
    },
    {
        match: /plantarium.*oxytropis longirostra|флора ссср.*oxytropis longirostra/i,
        url: 'https://www.plantarium.ru/lang/en/page/view/item/26396.html',
        citation: 'Шишкин Б. К. (ред.). Флора СССР. Т. 13. М.–Л.: Изд-во АН СССР, 1948. С. 56 / Plantarium: Oxytropis longirostra DC.',
    },
    {
        match: /info flora.*oxytropis helvetica|flora europaea.*oxytropis helvetica/i,
        url: 'https://www.infoflora.ch/fr/flore/oxytropis-helvetica.html',
        citation: 'Flora Helvetica (2018) / Info Flora: Oxytropis helvetica Scheele.',
    },
    {
        match: /world flora online.*oxytropis neglecta|flora europaea.*oxytropis neglecta/i,
        url: 'https://www.worldfloraonline.org/taxon/wfo-0000186584',
        citation: 'Tutin, T. G. et al. (1968). Oxytropis neglecta J.Gay ex Ten. In: Flora Europaea, Vol. 2 / World Flora Online.',
    },
    {
        match: /plantarium.*oxytropis revoluta/i,
        url: 'https://www.plantarium.ru/ref/Oxytropis+revoluta',
        citation: 'Васильченко И. Т., Федченко Б. А. Флора СССР. Т. 13. — М.; Л.: Изд-во АН СССР, 1948 / Плантариум: Oxytropis revoluta Ledeb.',
    },

]

export function resolveBookSource(sourceLabel) {
    if (!sourceLabel) return null;
    const found = BOOK_FILES_MAP.find((item) => item.match.test(sourceLabel));
    if (!found || !found.url) return null;

    return {
        url: found.url,
        citation: found.citation,
    }
}
