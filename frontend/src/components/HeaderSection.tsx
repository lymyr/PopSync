import type { ReactNode } from "react";
import styles from "./HeaderSection.module.css"

interface props {
    title: string;
    children: ReactNode
}

export default function HeaderSection({title, children}: props) {
    return (
        <section className={styles.container}>
            <h1 className={styles.header}>{title}</h1>
            <div>
                {children}
            </div>
        </section>
    )
}