package br.com.handyplan.domain;

import java.time.DayOfWeek;
import java.util.EnumSet;
import java.util.Set;

/** Dias da semana usados na recorrência (ex.: "SEG,QUA,SEX"). */
public enum DiaSemana {
    DOM(DayOfWeek.SUNDAY), SEG(DayOfWeek.MONDAY), TER(DayOfWeek.TUESDAY), QUA(DayOfWeek.WEDNESDAY),
    QUI(DayOfWeek.THURSDAY), SEX(DayOfWeek.FRIDAY), SAB(DayOfWeek.SATURDAY);

    private final DayOfWeek dia;

    DiaSemana(DayOfWeek dia) {
        this.dia = dia;
    }

    /** Converte "SEG,QUA" em um conjunto de DayOfWeek. */
    public static Set<DayOfWeek> parse(String recorrencia) {
        Set<DayOfWeek> dias = EnumSet.noneOf(DayOfWeek.class);
        for (String s : recorrencia.split(",")) {
            dias.add(valueOf(s.trim().toUpperCase()).dia);
        }
        return dias;
    }
}
