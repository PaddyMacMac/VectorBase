package uk.clairetech.vectorbase.catalogue.repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import uk.clairetech.vectorbase.catalogue.model.NewProduct;
import uk.clairetech.vectorbase.catalogue.model.Product;
import uk.clairetech.vectorbase.indexing.repository.EmbeddingSql;

@Repository
@RequiredArgsConstructor
public class ProductRepository {
    private static final String COLUMNS = """
            id, name, price, description, CAST(embedding AS real[]) AS coordinates, %s AS indexed
            """.formatted(EmbeddingSql.CURRENT).strip();

    private final JdbcClient jdbc;

    public List<Product> findAll(String model) {
        var sql = """
                SELECT %s
                FROM products
                ORDER BY id
                """.formatted(COLUMNS);
        return jdbc.sql(sql).param("model", model).query(ProductRepository::toProduct).list();
    }

    public Optional<Product> findById(long id, String model) {
        var sql = """
                SELECT %s
                FROM products
                WHERE id = :id
                """.formatted(COLUMNS);
        return jdbc.sql(sql)
                .param("id", id)
                .param("model", model)
                .query(ProductRepository::toProduct)
                .optional();
    }

    public Product create(NewProduct product, String model) {
        var sql = """
                INSERT INTO products (name, price, description, embedding)
                VALUES (:name, :price, :description, CAST(:coordinates AS vector))
                RETURNING %s
                """.formatted(COLUMNS);
        var embedding = product.embedding();
        return jdbc.sql(sql)
                .param("name", product.name())
                .param("price", product.price())
                .param("description", product.description())
                .param("coordinates", embedding == null ? null : Arrays.toString(embedding), Types.VARCHAR)
                .param("model", model)
                .query(ProductRepository::toProduct)
                .single();
    }

    public int updatePrice(long id, BigDecimal price) {
        return jdbc.sql("UPDATE products SET price = :price WHERE id = :id")
                .param("price", price)
                .param("id", id)
                .update();
    }

    public int updateDescription(long id, String description) {
        return jdbc.sql("UPDATE products SET description = :description WHERE id = :id")
                .param("description", description)
                .param("id", id)
                .update();
    }

    public int delete(long id) {
        return jdbc.sql("DELETE FROM products WHERE id = :id").param("id", id).update();
    }

    private static Product toProduct(ResultSet resultSet, int rowNumber) throws SQLException {
        return Product.builder()
                .id(resultSet.getLong("id"))
                .name(resultSet.getString("name"))
                .price(resultSet.getBigDecimal("price"))
                .description(resultSet.getString("description"))
                .embedding(toCoordinates(resultSet))
                .indexed(resultSet.getBoolean("indexed"))
                .build();
    }

    private static float[] toCoordinates(ResultSet resultSet) throws SQLException {
        var array = resultSet.getArray("coordinates");
        if (array == null) return null;
        try {
            var values = (Float[]) array.getArray();
            var coordinates = new float[values.length];
            for (var index = 0; index < values.length; index++) {
                coordinates[index] = values[index];
            }
            return coordinates;
        } finally {
            array.free();
        }
    }
}
