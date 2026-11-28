import { useState } from "react";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import HeaderSection from "../../components/HeaderSection";

export default function TmdbDetails() {
    const [pageState, setPageState] = useState<LoadingErrorState>()
    return (
        <HeaderSection title="TMDB">
            <p>pog</p>
        </HeaderSection>
    )
}