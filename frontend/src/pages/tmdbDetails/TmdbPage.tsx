import { useContext, useEffect, useState } from "react";
import type { LoadingErrorState } from "../../types/LoadingErrorState";
import HeaderSection from "../../components/HeaderSection";
import { Outlet, useLocation, useParams } from "react-router";
import authFetch from "../../features/auth/utils/authFetch";
import removeNullType from "../../features/generic/utils/removeNullType";
import UserContext from "../../features/auth/contexts/UserContext";
import SectionText from "../../components/SectionText";
import type { SeriesDetails } from "../../types/tmdb/Series";
import type { MovieDetails } from "../../types/tmdb/Movies";
import TmdbDetails from "./components/TmdbDetails";
import TmdbDetailsContext from "../../features/tmdb/contexts/TmdbDetailsContext";

export default function TmdbPage() {
    const [data, setData] = useState<SeriesDetails | MovieDetails | null>(null)
    const [pageState, setPageState] = useState<LoadingErrorState>({
        loading: false,
        error: null
    })
    const {setUser} = removeNullType(useContext(UserContext));
    const params = useParams()
    const location = useLocation();
    if (params.movieId === undefined && params.seriesId === undefined)
        throw new Error("media id param not found")
    const pathArr = location.pathname.split("/")                      // from tmdb search : from watch group
    const mediaType = pathArr[2] == "movies" || pathArr[2] == "series" ? pathArr[2] : pathArr[3]
    if (mediaType != "series" && mediaType != "movies")
        throw new Error(`Invalid media type: ${mediaType}. Expected series or movies`)

    useEffect(() => {
        const controller = new AbortController();
        ( async () => {
            try {
                setPageState({error: null, loading: true})
                const res = await authFetch(`/v1/media/${mediaType}/${params.movieId === undefined ? params.seriesId : params.movieId}`, setUser, {signal: controller.signal})
                if (res.ok) {
                    const json = await res.json() as {data: SeriesDetails | MovieDetails}
                    setData(json.data)
                }
                else {
                    const genericErr = await res.text()
                    throw new Error(genericErr)
                }
                setPageState({error: null, loading: false})
            }
            catch(e) {
                if ((e instanceof Error && e.name != "AbortError"))
                    setPageState({error: e.message, loading: false})
                else if (!(e instanceof Error))
                    setPageState({error: "something went wrong", loading: false})
            }
        })();

        return () => controller.abort()

    }, [setUser, params.movieId, params.seriesId, mediaType])

    return (
        <HeaderSection title={`${mediaType} Details`}>
            <TmdbDetailsContext value={[data, setData]}>
                {
                    pageState.error ?
                        <SectionText text={pageState.error}/> :
                    pageState.loading ?
                        <SectionText text="Loading..." /> :
                    data &&
                    <TmdbDetails />
                }

                    <Outlet />
            </TmdbDetailsContext>
        </HeaderSection>
    )
}