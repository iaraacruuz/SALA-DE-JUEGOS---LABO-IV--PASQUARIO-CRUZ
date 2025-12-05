import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError, of } from 'rxjs';

export interface Country {
  name: string;
  flag: string;
  code: string;
}

export interface Question {
  correctCountry: Country;
  options: string[];
  imageUrl: string;
}

@Injectable({
  providedIn: 'root'
})
export class CountriesService {
  // Usar endpoint específico de países independientes
  private apiUrl = 'https://restcountries.com/v3.1/independent?status=true';
  
  // Fallback: lista de países con banderas estáticas si falla la API
  private fallbackCountries: Country[] = [
    { name: 'Argentina', flag: 'https://flagcdn.com/w320/ar.png', code: 'AR' },
    { name: 'Brasil', flag: 'https://flagcdn.com/w320/br.png', code: 'BR' },
    { name: 'Chile', flag: 'https://flagcdn.com/w320/cl.png', code: 'CL' },
    { name: 'Uruguay', flag: 'https://flagcdn.com/w320/uy.png', code: 'UY' },
    { name: 'Paraguay', flag: 'https://flagcdn.com/w320/py.png', code: 'PY' },
    { name: 'Colombia', flag: 'https://flagcdn.com/w320/co.png', code: 'CO' },
    { name: 'Perú', flag: 'https://flagcdn.com/w320/pe.png', code: 'PE' },
    { name: 'Venezuela', flag: 'https://flagcdn.com/w320/ve.png', code: 'VE' },
    { name: 'Ecuador', flag: 'https://flagcdn.com/w320/ec.png', code: 'EC' },
    { name: 'Bolivia', flag: 'https://flagcdn.com/w320/bo.png', code: 'BO' },
    { name: 'México', flag: 'https://flagcdn.com/w320/mx.png', code: 'MX' },
    { name: 'Estados Unidos', flag: 'https://flagcdn.com/w320/us.png', code: 'US' },
    { name: 'Canadá', flag: 'https://flagcdn.com/w320/ca.png', code: 'CA' },
    { name: 'España', flag: 'https://flagcdn.com/w320/es.png', code: 'ES' },
    { name: 'Francia', flag: 'https://flagcdn.com/w320/fr.png', code: 'FR' },
    { name: 'Italia', flag: 'https://flagcdn.com/w320/it.png', code: 'IT' },
    { name: 'Alemania', flag: 'https://flagcdn.com/w320/de.png', code: 'DE' },
    { name: 'Reino Unido', flag: 'https://flagcdn.com/w320/gb.png', code: 'GB' },
    { name: 'Portugal', flag: 'https://flagcdn.com/w320/pt.png', code: 'PT' },
    { name: 'Países Bajos', flag: 'https://flagcdn.com/w320/nl.png', code: 'NL' },
    { name: 'Bélgica', flag: 'https://flagcdn.com/w320/be.png', code: 'BE' },
    { name: 'Suiza', flag: 'https://flagcdn.com/w320/ch.png', code: 'CH' },
    { name: 'Austria', flag: 'https://flagcdn.com/w320/at.png', code: 'AT' },
    { name: 'Suecia', flag: 'https://flagcdn.com/w320/se.png', code: 'SE' },
    { name: 'Noruega', flag: 'https://flagcdn.com/w320/no.png', code: 'NO' },
    { name: 'Dinamarca', flag: 'https://flagcdn.com/w320/dk.png', code: 'DK' },
    { name: 'Finlandia', flag: 'https://flagcdn.com/w320/fi.png', code: 'FI' },
    { name: 'Polonia', flag: 'https://flagcdn.com/w320/pl.png', code: 'PL' },
    { name: 'Rusia', flag: 'https://flagcdn.com/w320/ru.png', code: 'RU' },
    { name: 'Ucrania', flag: 'https://flagcdn.com/w320/ua.png', code: 'UA' },
    { name: 'Grecia', flag: 'https://flagcdn.com/w320/gr.png', code: 'GR' },
    { name: 'Turquía', flag: 'https://flagcdn.com/w320/tr.png', code: 'TR' },
    { name: 'Japón', flag: 'https://flagcdn.com/w320/jp.png', code: 'JP' },
    { name: 'China', flag: 'https://flagcdn.com/w320/cn.png', code: 'CN' },
    { name: 'Corea del Sur', flag: 'https://flagcdn.com/w320/kr.png', code: 'KR' },
    { name: 'India', flag: 'https://flagcdn.com/w320/in.png', code: 'IN' },
    { name: 'Tailandia', flag: 'https://flagcdn.com/w320/th.png', code: 'TH' },
    { name: 'Vietnam', flag: 'https://flagcdn.com/w320/vn.png', code: 'VN' },
    { name: 'Indonesia', flag: 'https://flagcdn.com/w320/id.png', code: 'ID' },
    { name: 'Filipinas', flag: 'https://flagcdn.com/w320/ph.png', code: 'PH' },
    { name: 'Australia', flag: 'https://flagcdn.com/w320/au.png', code: 'AU' },
    { name: 'Nueva Zelanda', flag: 'https://flagcdn.com/w320/nz.png', code: 'NZ' },
    { name: 'Sudáfrica', flag: 'https://flagcdn.com/w320/za.png', code: 'ZA' },
    { name: 'Egipto', flag: 'https://flagcdn.com/w320/eg.png', code: 'EG' },
    { name: 'Marruecos', flag: 'https://flagcdn.com/w320/ma.png', code: 'MA' },
    { name: 'Nigeria', flag: 'https://flagcdn.com/w320/ng.png', code: 'NG' },
    { name: 'Kenia', flag: 'https://flagcdn.com/w320/ke.png', code: 'KE' },
    { name: 'Arabia Saudita', flag: 'https://flagcdn.com/w320/sa.png', code: 'SA' },
    { name: 'Emiratos Árabes Unidos', flag: 'https://flagcdn.com/w320/ae.png', code: 'AE' },
    { name: 'Israel', flag: 'https://flagcdn.com/w320/il.png', code: 'IL' },
    { name: 'Irán', flag: 'https://flagcdn.com/w320/ir.png', code: 'IR' },
    { name: 'Irak', flag: 'https://flagcdn.com/w320/iq.png', code: 'IQ' }
  ];

  // Mapeo de nombres en inglés a español
  private countryTranslations: { [key: string]: string } = {
    'Argentina': 'Argentina',
    'Brazil': 'Brasil',
    'Chile': 'Chile',
    'Uruguay': 'Uruguay',
    'Paraguay': 'Paraguay',
    'Colombia': 'Colombia',
    'Peru': 'Perú',
    'Venezuela': 'Venezuela',
    'Ecuador': 'Ecuador',
    'Bolivia': 'Bolivia',
    'Mexico': 'México',
    'United States': 'Estados Unidos',
    'United States of America': 'Estados Unidos',
    'Canada': 'Canadá',
    'Spain': 'España',
    'France': 'Francia',
    'Italy': 'Italia',
    'Germany': 'Alemania',
    'United Kingdom': 'Reino Unido',
    'Portugal': 'Portugal',
    'Netherlands': 'Países Bajos',
    'Belgium': 'Bélgica',
    'Switzerland': 'Suiza',
    'Austria': 'Austria',
    'Sweden': 'Suecia',
    'Norway': 'Noruega',
    'Denmark': 'Dinamarca',
    'Finland': 'Finlandia',
    'Poland': 'Polonia',
    'Russia': 'Rusia',
    'Russian Federation': 'Rusia',
    'Ukraine': 'Ucrania',
    'Greece': 'Grecia',
    'Turkey': 'Turquía',
    'Japan': 'Japón',
    'China': 'China',
    'South Korea': 'Corea del Sur',
    'India': 'India',
    'Thailand': 'Tailandia',
    'Vietnam': 'Vietnam',
    'Indonesia': 'Indonesia',
    'Philippines': 'Filipinas',
    'Australia': 'Australia',
    'New Zealand': 'Nueva Zelanda',
    'South Africa': 'Sudáfrica',
    'Egypt': 'Egipto',
    'Morocco': 'Marruecos',
    'Nigeria': 'Nigeria',
    'Kenya': 'Kenia',
    'Saudi Arabia': 'Arabia Saudita',
    'United Arab Emirates': 'Emiratos Árabes Unidos',
    'Israel': 'Israel',
    'Iran': 'Irán',
    'Iraq': 'Irak',
    'Ireland': 'Irlanda',
    'Iceland': 'Islandia',
    'Romania': 'Rumania',
    'Czech Republic': 'República Checa',
    'Hungary': 'Hungría',
    'Croatia': 'Croacia',
    'Serbia': 'Serbia',
    'Bulgaria': 'Bulgaria',
    'Slovakia': 'Eslovaquia',
    'Slovenia': 'Eslovenia',
    'Lithuania': 'Lituania',
    'Latvia': 'Letonia',
    'Estonia': 'Estonia',
    'Albania': 'Albania',
    'North Macedonia': 'Macedonia del Norte',
    'Bosnia and Herzegovina': 'Bosnia y Herzegovina',
    'Montenegro': 'Montenegro',
    'Luxembourg': 'Luxemburgo',
    'Malta': 'Malta',
    'Cyprus': 'Chipre',
    'Cuba': 'Cuba',
    'Jamaica': 'Jamaica',
    'Dominican Republic': 'República Dominicana',
    'Puerto Rico': 'Puerto Rico',
    'Costa Rica': 'Costa Rica',
    'Panama': 'Panamá',
    'Guatemala': 'Guatemala',
    'Honduras': 'Honduras',
    'El Salvador': 'El Salvador',
    'Nicaragua': 'Nicaragua',
    'Haiti': 'Haití',
    'Trinidad and Tobago': 'Trinidad y Tobago',
    'Singapore': 'Singapur',
    'Malaysia': 'Malasia',
    'Taiwan': 'Taiwán',
    'Hong Kong': 'Hong Kong',
    'Pakistan': 'Pakistán',
    'Bangladesh': 'Bangladés',
    'Sri Lanka': 'Sri Lanka',
    'Nepal': 'Nepal',
    'Afghanistan': 'Afganistán',
    'Mongolia': 'Mongolia',
    'Myanmar': 'Birmania',
    'Cambodia': 'Camboya',
    'Laos': 'Laos',
    'Lebanon': 'Líbano',
    'Jordan': 'Jordania',
    'Kuwait': 'Kuwait',
    'Bahrain': 'Baréin',
    'Qatar': 'Catar',
    'Oman': 'Omán',
    'Yemen': 'Yemen',
    'Syria': 'Siria',
    'Palestine': 'Palestina',
    'Algeria': 'Argelia',
    'Tunisia': 'Túnez',
    'Libya': 'Libia',
    'Sudan': 'Sudán',
    'Ethiopia': 'Etiopía',
    'Ghana': 'Ghana',
    'Senegal': 'Senegal',
    'Ivory Coast': 'Costa de Marfil',
    'Cameroon': 'Camerún',
    'Uganda': 'Uganda',
    'Tanzania': 'Tanzania',
    'Zimbabwe': 'Zimbabue',
    'Angola': 'Angola',
    'Mozambique': 'Mozambique',
    'Madagascar': 'Madagascar',
    'Botswana': 'Botsuana',
    'Namibia': 'Namibia',
    'Zambia': 'Zambia'
  };

  constructor(private http: HttpClient) {}

  /**
   * Traduce el nombre del país de inglés a español
   */
  private translateCountryName(englishName: string): string {
    return this.countryTranslations[englishName] || englishName;
  }

  /**
   * Obtiene todos los países desde la API REST Countries con fallback
   */
  getCountries(): Observable<Country[]> {
    return this.http.get<any[]>(this.apiUrl).pipe(
      map(countries => 
        countries
          .filter(c => c.name?.common && c.flags?.png && c.cca2)
          .map(country => ({
            name: this.translateCountryName(country.name.common),
            flag: country.flags.png,
            code: country.cca2
          }))
          .sort((a, b) => a.name.localeCompare(b.name))
      ),
      catchError(error => {
        console.warn('API falló, usando países de respaldo:', error);
        return of(this.fallbackCountries);
      })
    );
  }

  /**
   * Genera preguntas de trivia con banderas
   * @param count Número de preguntas a generar
   */
  generateQuestions(count: number): Observable<Question[]> {
    return this.getCountries().pipe(
      map(countries => {
        const questions: Question[] = [];
        const usedCountries = new Set<string>();

        // Asegurar que haya suficientes países
        if (countries.length < 4) {
          console.error('No hay suficientes países disponibles');
          return [];
        }

        for (let i = 0; i < count && usedCountries.size < countries.length; i++) {
          // Seleccionar país correcto que no haya sido usado
          let correctCountry: Country;
          do {
            correctCountry = countries[Math.floor(Math.random() * countries.length)];
          } while (usedCountries.has(correctCountry.code));

          usedCountries.add(correctCountry.code);

          // Seleccionar 3 países incorrectos diferentes
          const incorrectCountries: Country[] = [];
          while (incorrectCountries.length < 3) {
            const randomCountry = countries[Math.floor(Math.random() * countries.length)];
            if (
              randomCountry.code !== correctCountry.code &&
              !incorrectCountries.find(c => c.code === randomCountry.code)
            ) {
              incorrectCountries.push(randomCountry);
            }
          }

          // Mezclar opciones (respuesta correcta + 3 incorrectas)
          const allOptions = [correctCountry, ...incorrectCountries];
          const shuffledOptions = allOptions
            .sort(() => Math.random() - 0.5)
            .map(country => country.name);

          questions.push({
            correctCountry,
            options: shuffledOptions,
            imageUrl: correctCountry.flag
          });
        }

        return questions;
      })
    );
  }
}
