import { Outlet } from "react-router"
import BrandLogo from "../BrandLogo"
import styles from "./FormContainer.module.css"

export default function FormContainer() {
    return (
        <div className={styles.container}>
            <div>
                <Outlet />
            </div>
            <div>
                <BrandLogo />
            </div>
        </div>
    )
}