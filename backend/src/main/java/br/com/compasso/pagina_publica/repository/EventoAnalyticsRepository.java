package br.com.compasso.pagina_publica.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import br.com.compasso.pagina_publica.entity.EventoAnalytics;

public interface EventoAnalyticsRepository extends JpaRepository<EventoAnalytics, UUID> {

    interface TotaisAnalytics {
        long getTotalVisitas();

        long getTotalCliques();
    }

    @Query("""
            select count(case when e.tipoEvento = 'visualizacao' then 1 end) as totalVisitas,
                   count(case when e.tipoEvento = 'clique_whatsapp' then 1 end) as totalCliques
            from EventoAnalytics e
            where e.professorId = :professorId
            """)
    TotaisAnalytics somarTotaisPorProfessor(@Param("professorId") UUID professorId);

    @Modifying(flushAutomatically = true)
    @Query("delete from EventoAnalytics e where e.professorId = :professorId")
    int deleteByProfessorId(@Param("professorId") UUID professorId);
}