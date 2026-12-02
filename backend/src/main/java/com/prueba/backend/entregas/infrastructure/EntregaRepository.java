package com.prueba.backend.entregas.infrastructure;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.prueba.backend.entregas.domain.Entrega;

public interface EntregaRepository extends JpaRepository<Entrega, Long> {

    interface EntregadoPorItem {

        Long getItemId();

        Long getTotal();
    }

    boolean existsByLoteId(Long loteId);

    @Query("select e.formulaItem.id as itemId, sum(e.cantidad) as total from Entrega e "
            + "where e.formulaItem.id in :itemIds group by e.formulaItem.id")
    List<EntregadoPorItem> sumarPorItem(@Param("itemIds") Collection<Long> itemIds);

    @Query("select coalesce(sum(e.cantidad), 0) from Entrega e where e.formulaItem.id = :itemId")
    long sumarDeItem(@Param("itemId") Long itemId);

    @Query("select e from Entrega e join fetch e.lote join fetch e.formulaItem i join fetch i.medicamento "
            + "join fetch e.usuario where i.formula.id = :formulaId order by e.entregadaEn desc, e.id desc")
    List<Entrega> findHistorial(@Param("formulaId") Long formulaId);

    @Query("select e from Entrega e join fetch e.lote join fetch e.formulaItem i join fetch i.medicamento "
            + "join fetch e.usuario where e.id = :id and i.formula.numero = :numero")
    Optional<Entrega> findDeFormula(@Param("numero") String numero, @Param("id") Long id);
}
