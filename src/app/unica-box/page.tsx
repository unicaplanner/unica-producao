import Image from "next/image";
import { HeroImage } from "@/components/unica-box/HeroImage";
import { Reveal } from "@/components/unica-box/Reveal";

const PRODUCT_URL = "https://www.unicaplanner.com.br/products/unica-box";
const IMAGE_URL =
  "https://cdn.shopify.com/s/files/1/0926/3480/8610/files/box_unica_271_1_922cb03b74ca94a14c345c4e951e1dcf.jpg?v=1738175005";

const FORMATOS = [
  {
    afeto: "Argolado",
    desc: "Para quem usa o planner com argolas e gosta de mudar tudo de lugar.",
    preco: "R$ 119,90",
    href: `${PRODUCT_URL}?variant=49690139296034`,
  },
  {
    afeto: "Disc",
    desc: "Para quem usa o sistema de discos e monta o planner do seu jeito.",
    preco: "R$ 119,90",
    href: `${PRODUCT_URL}?variant=49655254909218`,
  },
];

const PASSOS = [
  { n: "01", t: "Escolha o", afeto: "formato", d: "A5 Argolado ou A5 Disc, o que combina com o seu planner." },
  { n: "02", t: "Assine a edição", afeto: "2027", d: "Garanta a sua caixa na loja da Unica Planner." },
  { n: "03", t: "Abra a", afeto: "surpresa", d: "Todo mês chega uma caixa nova. Você só descobre quando abrir." },
];

const MARQUEE = ["Edição 2027", "Uma surpresa por mês", "A5 Argolado", "A5 Disc", "Unica Planner"];

export default function UnicaBoxPage() {
  return (
    <>
      <header className="nav">
        <a href="#topo" className="logo">
          <Image src="/unica-box/logo.svg" alt="UNICA PLANNER" width={97} height={20} unoptimized priority />
        </a>
        <nav className="nav__links">
          <a href="#como-funciona">Como funciona</a>
          <a href="#formatos">Formatos</a>
          <a href={PRODUCT_URL} className="btn btn--sm">
            Assinar
          </a>
        </nav>
      </header>

      <main id="topo">
        <section className="hero">
          <div className="hero__copy">
            <p className="caps label">Unica Box · Edição 2027</p>
            <h1 className="serif hero__title">
              <span className="mask">
                <span className="mask__in" style={{ animationDelay: "80ms" }}>
                  Uma surpresa
                </span>
              </span>
              <span className="mask">
                <span className="mask__in" style={{ animationDelay: "200ms" }}>
                  <em>única</em> todos
                </span>
              </span>
              <span className="mask">
                <span className="mask__in" style={{ animationDelay: "320ms" }}>
                  os meses.
                </span>
              </span>
            </h1>
            <p className="hero__lead">
              A assinatura da Unica Planner. Escolha o seu formato e receba uma caixa nova todo mês, para deixar o
              seu ano mais bonito.
            </p>
            <div className="hero__actions">
              <a href={PRODUCT_URL} className="btn">
                Quero a minha
              </a>
              <a href="#como-funciona" className="link">
                Como funciona ↓
              </a>
            </div>
          </div>
          <HeroImage src={IMAGE_URL} alt="Unica Box, edição 2027" />
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee__track">
            {[0, 1].map((k) => (
              <div className="marquee__set" key={k}>
                {MARQUEE.map((m) => (
                  <span key={m} className="serif">
                    {m} <i>·</i>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <section className="statement">
          <Reveal>
            <p className="serif statement__text">
              Todo mês, uma caixa nova na sua porta. <em>Você só descobre quando abrir.</em>
            </p>
          </Reveal>
        </section>

        <section id="como-funciona" className="steps">
          <Reveal>
            <p className="caps label">Como funciona</p>
            <h2 className="serif h2">
              Três passos. <em>Depois é só abrir.</em>
            </h2>
          </Reveal>
          <ol className="steps__list">
            {PASSOS.map((p, i) => (
              <li key={p.n}>
                <Reveal delay={i * 120}>
                  <span className="serif steps__n">{p.n}</span>
                  <h3 className="serif steps__t">
                    {p.t} <em>{p.afeto}</em>
                  </h3>
                  <p className="steps__d">{p.d}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section id="formatos" className="formatos">
          <Reveal>
            <p className="caps label">Formatos</p>
            <h2 className="serif h2">
              Escolha o seu. <em>A surpresa é por nossa conta.</em>
            </h2>
          </Reveal>
          <div className="formatos__grid">
            {FORMATOS.map((f, i) => (
              <Reveal key={f.afeto} delay={i * 120}>
                <article className="card">
                  <h3 className="serif card__t">
                    A5 <em>{f.afeto}</em>
                  </h3>
                  <p className="card__d">{f.desc}</p>
                  <div className="card__foot">
                    <span className="card__price">
                      {f.preco}
                      <small>a cada 30 dias</small>
                    </span>
                    <a href={f.href} className="btn btn--sm">
                      Assinar
                    </a>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="formatos__nota">
            Assinatura a cada 30 dias. Você recebe um link de pagamento e nada é cobrado automaticamente.
          </p>
        </section>

        {/* Moldura de cantos, no mesmo desenho da capa do guia da box. */}
        <section className="cover" aria-label="Box UP2027">
          <div className="cover__corners caps">
            <span>Unica Box</span>
            <span>2027</span>
          </div>
          <Reveal>
            <p className="serif cover__title">
              <em>box</em>
              <strong>UP2027</strong>
            </p>
          </Reveal>
          <div className="cover__corners">
            <span className="cover__note">o planejamento do próximo ano</span>
            <span className="caps">Unica Planner</span>
          </div>
        </section>
      </main>

      <footer className="foot">
        <Reveal>
          <h2 className="serif foot__title">
            Sua primeira surpresa <em>começa aqui.</em>
          </h2>
          <a href={PRODUCT_URL} className="btn">
            Assinar a Unica Box
          </a>
        </Reveal>
        <div className="foot__bar">
          <Image src="/unica-box/logo.svg" alt="UNICA PLANNER" width={97} height={20} unoptimized />
          <a href="https://www.unicaplanner.com.br">unicaplanner.com.br</a>
          <a href="mailto:contato@unicaplanner.com.br">contato@unicaplanner.com.br</a>
        </div>
      </footer>
    </>
  );
}
