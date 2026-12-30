'use client'
import {createContext,useContext} from 'react'
const PreviewContext=createContext(false)
export const useVehiclePreview=()=>useContext(PreviewContext)
export function VehiclePreviewProvider({children}:{children:React.ReactNode}){return <PreviewContext.Provider value={true}>{children}</PreviewContext.Provider>}
