import { INTRODUCTION } from '../../data/Introduction.js'
import './Introduction.css'

export const Introduction = () => {
    const data = Array.isArray(INTRODUCTION) ? INTRODUCTION[0] : INTRODUCTION

    return (
        <section className="intro">
            <div className="intro__container">
                <h1 className="intro__title">{data.title}</h1>

                <p className="intro__text">{data.text}</p>

                <div className="intro__goal">
                    <p className="intro__goal-text">{data.subtitle}</p>
                </div>

                <div className="features intro__features">
                    <h2 className="features__title">{data.features}</h2>
                    <ul className="features__list">
                        <li className="features__item">{data.point1}</li>
                        <li className="features__item">{data.point2}</li>
                        <li className="features__item">{data.point3}</li>
                    </ul>
                </div>
            </div>
        </section>
    )
}
