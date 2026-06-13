import Image from 'next/image'

// Plate ilustración de las pantallas auth MOBILE (frames ksJo2/K06an/I9mwE/
// YPutl/B4FXp): radius-xl, stroke crayon 1.5, sombra crayon y rotación ±2°,
// con la MISMA imagen que el AuthIllustrationPanel desktop. Solo existe
// <768px (md:hidden): en desktop la ilustración vive en el panel izquierdo.
// Tamaño por pantalla (230×200 o 200×170) según el explore de los frames.

export interface AuthPlateProps {
  width: number
  height: number
  rotate: 2 | -2
}

const STORY_PLATE_SRC = '/images/generated-1781140858526.png'

const ROTATION_CLASS: Record<AuthPlateProps['rotate'], string> = {
  2: 'rotate-2',
  [-2]: '-rotate-2',
}

export function AuthPlate ({ width, height, rotate }: AuthPlateProps) {
  return (
    <div
      data-slot='auth-plate'
      className={`relative overflow-hidden rounded-xl border-[1.5px] border-crayon shadow-crayon md:hidden ${ROTATION_CLASS[rotate]}`}
      style={{ width, height }}
    >
      <Image
        src={STORY_PLATE_SRC}
        alt=''
        fill
        sizes={`${width}px`}
        className='object-cover'
        priority
      />
    </div>
  )
}
