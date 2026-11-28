import ConnectionRequests from "./components/ConnectionRequests";
import styles from "./Connection.module.css"
import AcceptedConnections from "./components/AcceptedConnections";
import HeaderSection from "../../components/HeaderSection";

export default function Connection() {
    return (
        <div className={styles.container}>
            <HeaderSection title="Connection Requests">
                <ConnectionRequests />
            </HeaderSection>
            <HeaderSection title="Connections">
                <AcceptedConnections />
            </HeaderSection>
        </div>
    )
}