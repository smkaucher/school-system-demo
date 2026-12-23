/* public/img-এর ছবি; bg দিলে সেকশনের পেছনে বসে */
export const Photo = ({ name, alt = '', bg, eager }) => <img className={bg ? 'bg' : undefined} src={`${import.meta.env.BASE_URL}img/${name}.jpg`} alt={alt} loading={eager ? 'eager' : 'lazy'} />

export const PageBanner = ({ photo, title }) => <header className="page-banner has-bg"><Photo bg eager name={photo} /><h1>{title}</h1></header>
