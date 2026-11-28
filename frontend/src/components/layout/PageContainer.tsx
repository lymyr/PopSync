import { Outlet } from "react-router";
import Header from "../Header";
import styles from "./PageContainer.module.css"

export default function PageContainer() {
    return (
        <div className={styles.container}>
            <Header />
            <main>
                <Outlet />
            </main>
        </div>
    )
}